const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const skuController = require('../controllers/skuController');

// All SKU routes require authentication
router.use(verifyToken);

router.get('/', skuController.getAll);
router.get('/:id', skuController.getById);
router.get('/:id/cost', skuController.getCostBreakdown);

module.exports = router;