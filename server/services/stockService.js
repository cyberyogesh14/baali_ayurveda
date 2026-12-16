const Order = require('../models/Order');
const Product = require('../models/Product');
const { invalidateCatalogueCache } = require('../utils/catalogueCache');

/**
 * Stock handling for orders.
 *
 * COD keeps the original behaviour: stock is decremented once the order is
 * created. Online orders use the same decrement as a *reservation* so the
 * stock cannot be sold twice while the customer is on the Razorpay page; if the
 * payment never completes the reservation is released again.
 *
 * `stockReserved` / `stockRestored` make both directions exactly-once, so a
 * cancelled payment or a replayed webhook can never restore the same units
 * twice.
 */

const claimReservation = (orderId) =>
  Order.findOneAndUpdate(
    { _id: orderId, stockReserved: { $ne: true } },
    { $set: { stockReserved: true, stockRestored: false } },
    { new: true }
  );

const claimRestore = (orderId) =>
  Order.findOneAndUpdate(
    { _id: orderId, stockReserved: true, stockRestored: { $ne: true } },
    { $set: { stockReserved: false, stockRestored: true } },
    { new: true }
  );

const claimRelease = (orderId) =>
  Order.findOneAndUpdate(
    { _id: orderId, stockReserved: true, stockRestored: { $ne: true } },
    { $set: { stockReserved: false } },
    { new: true }
  );

/**
 * Guarded decrement for orders (audit findings F-02 & F-07).
 *
 * Iterates lines sequentially with an atomic `findOneAndUpdate` guarded on
 * `stock >= quantity`. When `!session`, any lines already decremented are
 * compensated via `restoreStockForOrder` if a later line fails.
 *
 * `isActive` is derived inside the same pipeline update so a sold-out product
 * deactivates and an admin-unpublished product is never silently reactivated.
 *
 * @param {Array<{product: ObjectId, quantity: number, isActive?: boolean}>} cartLines
 * @param {{session?: import('mongoose').ClientSession, deactivatedProducts?: Set<string>}} [options]
 * @returns {Promise<boolean>} false when any line could not be decremented
 */
const decrementStockForOrder = async (cartLines, options = {}) => {
  const { session, deactivatedProducts } = options;
  if (!Array.isArray(cartLines) || cartLines.length === 0) {
    return true;
  }

  const succeeded = [];

  for (const line of cartLines) {
    const remaining = { $subtract: ['$stock', line.quantity] };
    const allowActive = line.isActive !== false;

    const prev = await Product.findOneAndUpdate(
      { _id: line.product, stock: { $gte: line.quantity } },
      [
        {
          $set: {
            stock: remaining,
            isActive: {
              $cond: [
                { $and: [{ $literal: allowActive }, '$isActive'] },
                { $gt: [remaining, 0] },
                false,
              ],
            },
          },
        },
      ],
      { new: false, session, projection: { stock: 1, isActive: 1 } }
    );

    if (!prev) {
      if (!session && succeeded.length > 0) {
        await restoreStockForOrder(succeeded);
      }
      return false;
    }

    const newStock = prev.stock - line.quantity;
    const wasActive = allowActive && prev.isActive !== false;
    const deactivatedHere = newStock === 0 && wasActive;
    if (deactivatedHere) {
      deactivatedProducts?.add(String(line.product));
    }

    succeeded.push({
      product: line.product,
      quantity: line.quantity,
      restoreVisibility: deactivatedHere,
    });
  }

  // Only once outside a transaction. Invalidating inside a transaction that
  // later aborts would drop the cache for nothing; callers using a session
  // invalidate after commit.
  if (!session) await invalidateCatalogueCache();
  return true;
};

/**
 * Puts back stock that `decrementStockForOrder` took.
 *
 * Two callers, and the difference between them is why visibility is a per-line flag
 * rather than a value this function guesses at:
 *
 *   - order creation compensation, on deployments without transaction support, where
 *     a later step fails after the stock was already claimed. Nothing else has
 *     touched the product, so the pre-order activation state is the correct one to
 *     restore (`restoreVisibility: true`).
 *
 *   - order cancellation (audit finding F-07), where the product may have been
 *     unpublished by an admin at any point since. Only lines whose own stock-out
 *     caused the deactivation (`restoreVisibility: true`) are brought back online;
 *     every other line keeps whatever state it is in, so a cancellation can never
 *     publish a product a human took down.
 *
 * @param {Array<{product: ObjectId, quantity: number, restoreVisibility?: boolean}>} lines
 * @param {{session?: import('mongoose').ClientSession}} [options]
 */
const restoreStockForOrder = async (lines, options = {}) => {
  const { session } = options;
  if (!Array.isArray(lines) || lines.length === 0) {
    return;
  }

  const bulkOps = lines.map((line) => {
    const restored = { $add: ['$stock', line.quantity] };

    return {
      updateOne: {
        filter: { _id: line.product },
        update: [
          {
            $set: {
              stock: restored,
              // Derived from the value the product ends up with, inside the same
              // atomic update, so this cannot race a concurrent stock change.
              isActive: line.restoreVisibility
                ? { $gt: [restored, 0] }
                : '$isActive',
            },
          },
        ],
      },
    };
  });

  await Product.bulkWrite(bulkOps, { ordered: true, session });
  if (!session) await invalidateCatalogueCache();
};

const syncDeactivatedByStockOut = async (order, deactivatedProducts) => {
  const items = order.items || [];
  const setFields = {};
  items.forEach((item, idx) => {
    const flag = deactivatedProducts.has(String(item.product));
    if (Boolean(item.deactivatedByStockOut) !== flag) {
      setFields[`items.${idx}.deactivatedByStockOut`] = flag;
    }
    item.deactivatedByStockOut = flag;
  });
  if (Object.keys(setFields).length > 0) {
    await Order.updateOne({ _id: order._id }, { $set: setFields });
  }
};

/**
 * Reserves stock for a newly created order.
 * Returns false when the reservation could not be taken (e.g. stock changed
 * between validation and creation).
 */
const reserveStock = async (order) => {
  const claimed = await claimReservation(order._id);
  if (!claimed) {
    return true;
  }

  const deactivatedProducts = new Set();
  const items = (claimed.items && claimed.items.length ? claimed.items : order.items) || [];
  const lines = items.map((item) => ({
    product: item.product,
    quantity: item.quantity,
  }));

  const ok = await decrementStockForOrder(lines, { deactivatedProducts });

  if (!ok) {
    // Roll the claim back so the order can be retried or released cleanly.
    await claimRelease(order._id);
    return false;
  }

  await syncDeactivatedByStockOut(claimed, deactivatedProducts);
  return true;
};

/**
 * Releases a reservation. Safe to call repeatedly - only the first call
 * actually puts stock back.
 */
const releaseStock = async (order) => {
  const claimed = await claimRestore(order._id);
  if (!claimed) {
    return false;
  }

  const items = (claimed.items && claimed.items.length ? claimed.items : order.items) || [];
  await restoreStockForOrder(
    items.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      restoreVisibility: item.deactivatedByStockOut === true,
    }))
  );
  return true;
};

/**
 * Makes sure a paid order has its stock actually decremented. Used by the
 * webhook path, where the reservation may never have been taken.
 */
const ensureStockDeducted = async (order) => {
  const claimed = await claimReservation(order._id);
  if (!claimed) {
    return true;
  }

  const deactivatedProducts = new Set();
  const items = (claimed.items && claimed.items.length ? claimed.items : order.items) || [];
  const lines = items.map((item) => ({
    product: item.product,
    quantity: item.quantity,
  }));

  const ok = await decrementStockForOrder(lines, { deactivatedProducts });
  if (!ok) {
    await claimRelease(order._id);
    return false;
  }

  await syncDeactivatedByStockOut(claimed, deactivatedProducts);
  return true;
};

module.exports = {
  decrementStockForOrder,
  restoreStockForOrder,
  reserveStock,
  releaseStock,
  ensureStockDeducted,
};
