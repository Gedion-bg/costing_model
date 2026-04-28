const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const bomController = require('../controllers/bomController');

router.use(verifyToken);

// Get BOM for a specific SKU (read access for all authenticated users)
router.get('/skus/:skuId/bom', bomController.getBOMBySku);

// Update a BOM item (PLANT or EXECUTIVE only)
router.put('/bom/:id', authorize('PLANT', 'EXECUTIVE'), bomController.updateBOMItem);

module.exports = router;