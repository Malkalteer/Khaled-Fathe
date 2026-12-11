const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { getStats } = require('../controllers/adminController');
const translateController = require('../controllers/translateController');
const { translateValidation } = require('../middleware/validation');

const router = express.Router();
const admin = [requireAuth, requireAdmin];

// الترجمة تستهلك رصيد Gemini: حد معقول حتى لو سُرقت جلسة المدير
const translateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { message: 'طلبات ترجمة كثيرة، حاول بعد قليل' },
});

router.get('/stats', ...admin, getStats);
router.post('/translate', ...admin, translateLimiter, translateValidation, translateController.translate);
router.get('/translate/status', ...admin, translateController.status);
router.post('/translate/missing', ...admin, translateLimiter, translateController.translateMissing);

module.exports = router;
