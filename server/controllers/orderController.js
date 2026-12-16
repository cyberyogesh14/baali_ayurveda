const Order = require('../models/Order');
const { ORDER_PUBLIC_FIELDS } = require('../models/Order');
const emailService = require('../services/emailService');
const stockService = require('../services/stockService');
const ApiError = require('../services/ApiError');
const { runInTransaction } = require('../services/transactionRunner');
const generateOrderId = require('../utils/generateOrderId');
const { invalidateCatalogueCache } = require('../utils/catalogueCache');
const {
  buildOrderFromCart,
  buildOrderFromItems,
  normaliseAddress,
  validateAddress,
} = require('../services/pricingService');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const compensationLines = (cartLines) =>
  cartLines.map((line) => ({
    product: line.product,
    quantity: line.quantity,
    restoreVisibility: true,
  }));

const createOrderWithUniqueNumber = async (orderData, session) => {
  const [created] = await Order.create(
    [orderData],
    session ? { session } : {}
  );
  return created;
};

const formatClientOrderSummary = (order, customerInput = {}) => ({
  id: order.orderNumber || String(order._id),
  _id: String(order._id),
  orderNumber: order.orderNumber,
  date: order.createdAt,
  status: order.orderStatus,
  paymentStatus: order.paymentStatus,
  payment: order.paymentChannel || order.paymentMethod,
  customer: {
    firstName:
      customerInput.firstName ||
      order.shippingAddress?.fullName?.split(' ')[0] ||
      '',
    lastName:
      customerInput.lastName ||
      order.shippingAddress?.fullName?.split(' ').slice(1).join(' ') ||
      '',
    email: customerInput.email || order.guestEmail || '',
    phone: order.shippingAddress?.phone || '',
    address: order.shippingAddress?.addressLine1 || '',
    city: order.shippingAddress?.city || '',
    state: order.shippingAddress?.state || '',
    pincode: order.shippingAddress?.pincode || '',
  },
  items: (order.items || []).map((item) => ({
    id: String(item.product),
    name: item.name,
    price: item.price,
    qty: item.quantity,
    image: item.image,
  })),
  subtotal: order.subtotal,
  discount: order.discount,
  shipping: order.shippingFee,
  gstAmount: order.gstAmount,
  total: order.totalAmount,
});

exports.createOrder = async (req, res, next) => {
  try {
    const { paymentMethod, notes } = req.body;

    if (!paymentMethod || !['cod', 'online'].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Valid payment method is required (cod or online)',
      });
    }

    if (paymentMethod === 'online') {
      return res.status(400).json({
        success: false,
        message:
          'Online payments must be completed through the Razorpay checkout',
      });
    }

    const shippingAddress = normaliseAddress(req.body.shippingAddress);
    validateAddress(shippingAddress);

    const { cart, orderItems, cartLines, totals } = await buildOrderFromCart({
      userId: req.user._id,
    });

    const orderNumber = await generateOrderId();

    const populatedOrder = await runInTransaction(async (session) => {
      const deactivatedProducts = new Set();
      const claimed = await stockService.decrementStockForOrder(cartLines, {
        session,
        deactivatedProducts,
      });

      if (!claimed) {
        throw new ApiError(
          409,
          'Some items just went out of stock. Please review your cart and try again.'
        );
      }

      const finalItems = orderItems.map((item) => ({
        ...item,
        deactivatedByStockOut: deactivatedProducts.has(String(item.product)),
      }));

      let order;
      try {
        order = await createOrderWithUniqueNumber(
          {
            user: req.user._id,
            isGuest: false,
            orderNumber,
            items: finalItems,
            shippingAddress,
            subtotal: totals.subtotal,
            discount: totals.discount,
            shippingFee: totals.shippingFee,
            gstAmount: totals.gstAmount,
            totalAmount: totals.totalAmount,
            paymentMethod,
            paymentChannel: 'cod',
            paymentStatus: 'cod',
            orderStatus: 'pending',
            notes: notes ? String(notes).slice(0, 500) : '',
          },
          session
        );
      } catch (error) {
        if (!session) await stockService.restoreStockForOrder(compensationLines(cartLines));
        throw error;
      }

      try {
        cart.items = [];
        await cart.save(session ? { session } : {});
      } catch (error) {
        if (session) throw error;
        await Promise.all([
          stockService.restoreStockForOrder(compensationLines(cartLines)),
          Order.deleteOne({ _id: order._id }),
        ]);
        throw error;
      }

      let freshOrder = Order.findById(order._id);
      if (session) freshOrder = freshOrder.session(session);

      return freshOrder.populate('user', 'name email');
    }).finally(async () => {
      await invalidateCatalogueCache();
    });

    try {
      await emailService.sendOrderConfirmationEmail({
        to: req.user.email,
        customerName: req.user.name,
        orderNumber: populatedOrder.orderNumber,
        orderDate: populatedOrder.createdAt.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        items: orderItems,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingFee: totals.shippingFee,
        gstAmount: totals.gstAmount,
        totalAmount: totals.totalAmount,
        shippingAddress,
        paymentMethod,
        paymentStatus: populatedOrder.paymentStatus,
        razorpayPaymentId: '',
        orderStatus: populatedOrder.orderStatus,
      });
    } catch (error) {
      console.error('Order confirmation email failed:', error.message);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: populatedOrder,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

/**
 * Guest / direct storefront checkout (`POST /api/orders/guest`).
 * Never trusts client-supplied prices or totals; computes everything from MongoDB
 * and atomically claims stock via `stockService.decrementStockForOrder`.
 */
exports.createGuestOrder = async (req, res, next) => {
  try {
    const customer = req.body.customer || {};
    const paymentChoice = String(req.body.payment || req.body.paymentMethod || 'cod')
      .trim()
      .toLowerCase();
    const items = req.body.items;

    if (!['cod', 'upi', 'card'].includes(paymentChoice)) {
      return res.status(400).json({
        success: false,
        message: 'Valid payment method is required (cod, upi, or card)',
      });
    }

    const guestEmail = String(customer.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(guestEmail)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required',
      });
    }

    const shippingAddress = normaliseAddress({
      ...customer,
      ...(req.body.shippingAddress || {}),
    });
    validateAddress(shippingAddress);

    const { orderItems, cartLines, totals } = await buildOrderFromItems(items);
    const orderNumber = await generateOrderId();

    const isCod = paymentChoice === 'cod';
    const paymentMethod = isCod ? 'cod' : 'online';
    const paymentStatus = isCod ? 'cod' : 'pending';

    const createdOrder = await runInTransaction(async (session) => {
      const deactivatedProducts = new Set();
      const claimed = await stockService.decrementStockForOrder(cartLines, {
        session,
        deactivatedProducts,
      });

      if (!claimed) {
        throw new ApiError(
          409,
          'Some items just went out of stock. Please review your cart and try again.'
        );
      }

      const finalItems = orderItems.map((item) => ({
        ...item,
        deactivatedByStockOut: deactivatedProducts.has(String(item.product)),
      }));

      try {
        return await createOrderWithUniqueNumber(
          {
            user: req.user ? req.user._id : null,
            isGuest: !req.user,
            guestEmail,
            orderNumber,
            items: finalItems,
            shippingAddress,
            subtotal: totals.subtotal,
            discount: totals.discount,
            shippingFee: totals.shippingFee,
            gstAmount: totals.gstAmount,
            totalAmount: totals.totalAmount,
            paymentMethod,
            paymentChannel: paymentChoice,
            paymentStatus,
            orderStatus: 'pending',
            notes: req.body.notes ? String(req.body.notes).slice(0, 500) : '',
          },
          session
        );
      } catch (error) {
        if (!session) await stockService.restoreStockForOrder(compensationLines(cartLines));
        throw error;
      }
    }).finally(async () => {
      await invalidateCatalogueCache();
    });

    try {
      await emailService.sendOrderConfirmationEmail({
        to: guestEmail,
        customerName: shippingAddress.fullName,
        orderNumber: createdOrder.orderNumber,
        orderDate: createdOrder.createdAt.toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        items: orderItems,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingFee: totals.shippingFee,
        gstAmount: totals.gstAmount,
        totalAmount: totals.totalAmount,
        shippingAddress,
        paymentMethod,
        paymentStatus: createdOrder.paymentStatus,
        razorpayPaymentId: '',
        orderStatus: createdOrder.orderStatus,
      });
    } catch (error) {
      console.error('Guest order confirmation email failed:', error.message);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: createdOrder,
      order: formatClientOrderSummary(createdOrder, customer),
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);
    const skip = (page - 1) * limit;
    const filter = { user: req.user._id };

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .select(ORDER_PUBLIC_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .select(ORDER_PUBLIC_FIELDS)
      .populate('user', 'name email phone')
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const isOwner = order.user && order.user._id.toString() === req.user._id.toString();
    const isPrivileged = ['admin', 'staff'].includes(req.user.role);

    if (!isOwner && !isPrivileged) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order',
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

exports.trackOrder = async (req, res, next) => {
  try {
    const { orderNumber } = req.params;

    if (!orderNumber || !orderNumber.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Order number is required',
      });
    }

    const order = await Order.findOne({
      orderNumber: orderNumber.trim().toUpperCase(),
    })
      .select(
        'orderNumber orderStatus paymentStatus createdAt updatedAt shippingAddress.fullName items'
      )
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    res.json({
      success: true,
      data: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        customerName: order.shippingAddress?.fullName,
        itemCount: order.items?.length || 0,
        placedAt: order.createdAt,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.cancelOrder = async (req, res, next) => {
  try {
    const existing = await Order.findById(req.params.id)
      .select('user orderStatus')
      .lean();

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
      });
    }

    const isOwner = existing.user && existing.user.toString() === req.user._id.toString();
    if (!isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this order',
      });
    }

    if (!['pending', 'confirmed'].includes(existing.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage',
      });
    }

    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
        orderStatus: { $in: ['pending', 'confirmed'] },
      },
      {
        $set: { orderStatus: 'cancelled' },
        $push: { timeline: { status: 'cancelled', date: new Date() } },
      },
      { new: true }
    );

    if (!cancelledOrder) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage',
      });
    }

    if (cancelledOrder.paymentMethod === 'online' && cancelledOrder.stockReserved) {
      await stockService.releaseStock(cancelledOrder);
    } else {
      const claimedRestore = await Order.findOneAndUpdate(
        { _id: cancelledOrder._id, stockRestored: { $ne: true } },
        { $set: { stockRestored: true } },
        { new: true }
      );
      if (claimedRestore) {
        await stockService.restoreStockForOrder(
          claimedRestore.items.map((item) => ({
            product: item.product,
            quantity: item.quantity,
            restoreVisibility: item.deactivatedByStockOut === true,
          }))
        );
      }
    }

    await invalidateCatalogueCache();
    const updatedOrder = (await Order.findById(cancelledOrder._id)) || cancelledOrder;

    res.json({
      success: true,
      message: 'Order cancelled',
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};
