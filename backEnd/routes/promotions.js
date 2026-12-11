const express = require('express');
const controller = require('../controllers/promotionController');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { idParam } = require('../middleware/validation');

const router = express.Router();
const admin = [requireAuth, requireAdmin];

router.get('/active', controller.active);
router.get('/', ...admin, controller.list);
router.post('/', ...admin, controller.create);
router.put('/:id', ...admin, idParam(), controller.update);
router.delete('/:id', ...admin, idParam(), controller.remove);

module.exports = router;
