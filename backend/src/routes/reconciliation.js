const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const upload = require('../config/multer');
const reconciliationController = require('../controllers/reconciliationController');

router.use(verifyToken);

// Read-only endpoints
router.get('/suspense', authorize('FINANCE', 'EXECUTIVE'), reconciliationController.getSuspensePool);
router.get('/summary', authorize('FINANCE', 'EXECUTIVE'), reconciliationController.getSummary);
router.get('/purity', authorize('FINANCE', 'EXECUTIVE'), reconciliationController.getPurity);
router.get('/imports', authorize('FINANCE', 'EXECUTIVE'), reconciliationController.getImports); // <-- NEW

// Write operations
router.post('/upload', authorize('FINANCE'), upload.single('file'), reconciliationController.upload);
router.post('/map', authorize('FINANCE'), reconciliationController.mapOrphan);

module.exports = router;