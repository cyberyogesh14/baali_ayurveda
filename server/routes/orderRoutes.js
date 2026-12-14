const express = require('express');
const router = express.Router();
const {
  createOrder,
  createGuestOrder,
  getOrders,
  getOrderById,
  trackOrder,
  cancelOrder,
} = require('../controllers/orderController');
const protect = require('../middleware/authMiddleware');
const { optionalAuth } = require('../middleware/authMiddleware');
const { orderLimiter } = require('../middleware/rateLimitMiddleware');

router.get('/track/:orderNumber', trackOrder);
router.post('/guest', orderLimiter, optionalAuth, createGuestOrder);

router.use(protect);

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', orderLimiter, createOrder);
router.put('/:id/cancel', cancelOrder);

module.exports = router;
