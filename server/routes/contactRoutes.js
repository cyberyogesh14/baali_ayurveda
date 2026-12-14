const express = require('express');
const router = express.Router();
const { submitContactMessage } = require('../controllers/contactController');
const { emailLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/', emailLimiter, submitContactMessage);

module.exports = router;
