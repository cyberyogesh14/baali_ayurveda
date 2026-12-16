const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { getSettings } = require('../controllers/settingsController');
const ApiError = require('./ApiError');

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const PRICING_PRODUCT_FIELDS =
  '_id name nameHi slug sku price mrp stock isActive image images';

/**
 * Resolves a raw list of item references (`{ product | productId | slug, quantity | qty }`)
 * directly from MongoDB and computes authoritative order lines and totals.
 * Client-supplied prices or totals are never accepted.
 */
const buildOrderFromItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  const objectIds = [];
  const slugs = [];

  for (const item of rawItems) {
    const rawId = item.product?._id || item.product || item.productId;
    if (rawId && mongoose.isValidObjectId(String(rawId))) {
      objectIds.push(String(rawId));
    } else if (item.slug) {
      slugs.push(String(item.slug).trim());
    } else if (item.id) {
      slugs.push(String(item.id).trim());
    }
  }

  const orClauses = [];
  if (objectIds.length) orClauses.push({ _id: { $in: objectIds } });
  if (slugs.length) orClauses.push({ slug: { $in: slugs } });

  const products = orClauses.length
    ? await Product.find({ $or: orClauses }).select(PRICING_PRODUCT_FIELDS).lean()
    : [];

  const byId = new Map(products.map((p) => [String(p._id), p]));
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  // Aggregate duplicate lines for the same product so stock/qty checks cannot be bypassed
  // by repeating the same product across multiple array entries.
  const mergedLines = new Map();
  for (const item of rawItems) {
    const rawId = item.product?._id || item.product || item.productId;
    const slugKey = item.slug || item.id;
    const product =
      (rawId && byId.get(String(rawId))) ||
      (slugKey && bySlug.get(String(slugKey).trim())) ||
      null;

    const quantity = Number(item.quantity ?? item.qty ?? 0);

    if (!product || !product.isActive) {
      const name = product?.name || item.product?.name || slugKey || 'Unknown';
      throw new ApiError(400, `Product ${name} is no longer available`);
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new ApiError(400, `Invalid quantity for ${product.name}`);
    }

    const key = String(product._id);
    const existing = mergedLines.get(key);
    if (existing) {
      const combinedQty = existing.quantity + quantity;
      if (combinedQty > 100) {
        throw new ApiError(400, `Invalid quantity for ${product.name}`);
      }
      existing.quantity = combinedQty;
    } else {
      mergedLines.set(key, { product, quantity });
    }
  }

  const orderItems = [];
  const cartLines = [];
  let subtotal = 0;
  let totalDiscount = 0;

  for (const { product, quantity } of mergedLines.values()) {
    if (product.stock < quantity) {
      throw new ApiError(
        400,
        `Insufficient stock for ${product.name}. Available: ${product.stock}`
      );
    }

    const itemDiscount = (product.mrp - product.price) * quantity;

    subtotal += product.mrp * quantity;
    totalDiscount += itemDiscount;

    const firstImage =
      product.image ||
      (product.images && product.images.length > 0 ? product.images[0].url : '');

    orderItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      quantity,
      price: product.price,
      image: firstImage,
      deactivatedByStockOut: product.stock - quantity <= 0,
    });

    cartLines.push({
      product: product._id,
      quantity,
      availableStock: product.stock,
      isActive: product.isActive,
    });
  }

  const settings = await getSettings();
  const rawThreshold =
    settings.freeDeliveryThreshold === undefined ||
    settings.freeDeliveryThreshold === null ||
    settings.freeDeliveryThreshold === ''
      ? NaN
      : Number(settings.freeDeliveryThreshold);
  const freeDeliveryThreshold = Number.isFinite(rawThreshold) ? rawThreshold : 499;
  const deliveryFee = Number(settings.deliveryFee) || 0;
  const gstPercentage = Number(settings.gstPercentage) || 0;

  const shippingFee = subtotal >= freeDeliveryThreshold ? 0 : deliveryFee;
  const gstAmount = Math.round((subtotal - totalDiscount) * gstPercentage) / 100;
  const totalAmount = round2(subtotal - totalDiscount + shippingFee + gstAmount);

  return {
    orderItems,
    cartLines,
    totals: {
      subtotal: round2(subtotal - totalDiscount),
      grossSubtotal: round2(subtotal),
      discount: round2(totalDiscount),
      shippingFee: round2(shippingFee),
      gstAmount: round2(gstAmount),
      totalAmount,
    },
  };
};

/**
 * Rebuilds the order lines and totals straight from MongoDB for an authenticated user's cart.
 */
const buildOrderFromCart = async ({ userId, cart: providedCart } = {}) => {
  const cart = providedCart || (await Cart.findOne({ user: userId }));

  if (!cart || !cart.items || cart.items.length === 0) {
    throw new ApiError(400, 'Cart is empty');
  }

  const { orderItems, cartLines, totals } = await buildOrderFromItems(cart.items);

  return {
    cart,
    orderItems,
    cartLines,
    totals,
  };
};

const cartFingerprint = (orderItems, totalAmount) => {
  const signature = orderItems
    .map((item) => `${item.product}:${item.quantity}`)
    .sort()
    .join('|');

  return `${signature}::${round2(totalAmount)}`;
};

const normaliseAddress = (shippingAddress = {}) => {
  const firstName = String(shippingAddress.firstName || '').trim();
  const lastName = String(shippingAddress.lastName || '').trim();
  const combinedName = [firstName, lastName].filter(Boolean).join(' ').trim();

  return {
    fullName: String(shippingAddress.fullName || combinedName || '').trim(),
    phone: String(shippingAddress.phone || '').replace(/\D/g, '').trim(),
    addressLine1: String(
      shippingAddress.addressLine1 || shippingAddress.address || ''
    ).trim(),
    addressLine2: String(shippingAddress.addressLine2 || '').trim(),
    city: String(shippingAddress.city || '').trim(),
    state: String(shippingAddress.state || '').trim(),
    pincode: String(shippingAddress.pincode || '').trim(),
    country: String(shippingAddress.country || 'India').trim() || 'India',
  };
};

const validateAddress = (address) => {
  const required = [
    'fullName',
    'phone',
    'addressLine1',
    'city',
    'state',
    'pincode',
  ];
  const missing = required.filter((field) => !address[field]);

  if (missing.length) {
    throw new ApiError(400, 'Complete shipping address is required');
  }

  if (!/^\d{10}$/.test(address.phone)) {
    throw new ApiError(400, 'Enter a valid 10-digit phone number');
  }

  if (!/^\d{6}$/.test(address.pincode)) {
    throw new ApiError(400, 'Enter a valid 6-digit pincode');
  }
};

module.exports = {
  buildOrderFromItems,
  buildOrderFromCart,
  cartFingerprint,
  normaliseAddress,
  validateAddress,
  round2,
  ApiError,
};
