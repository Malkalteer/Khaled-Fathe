const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const controller = require('../controllers/settingsController');

const router = express.Router();

router.get('/', controller.get);
router.get('/defaults', requireAuth, requireAdmin, controller.defaults);
router.put('/', requireAuth, requireAdmin, controller.update);

module.exports = router;
