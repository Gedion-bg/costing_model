const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const orController = require('../controllers/orController');
const db = require('../config/database'); // <-- Add this import

router.use(verifyToken);

// ----- Existing Pillar 8 routes -----
router.post('/plan/generate', authorize('EXECUTIVE', 'PLANT'), orController.generatePlan);
router.get('/plan/current', authorize('EXECUTIVE', 'PLANT'), orController.getCurrentPlan);
router.post('/plan/:id/approve', authorize('EXECUTIVE'), orController.approvePlan);
router.get('/safety-stock', authorize('EXECUTIVE', 'FINANCE', 'PLANT'), orController.getSafetyStock);
router.get('/requisitions/pending', authorize('EXECUTIVE', 'FINANCE', 'PLANT'), orController.getPendingRequisitions);

// ----- NEW: Changeover Matrix endpoint (read‑only for authenticated users) -----
router.get('/changeover-matrix', verifyToken, async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT cm.*, 
              f.sku_code as from_sku_code, 
              t.sku_code as to_sku_code
       FROM changeover_matrix cm
       JOIN sku_master f ON cm.from_sku_id = f.id
       JOIN sku_master t ON cm.to_sku_id = t.id
       ORDER BY f.sku_code, t.sku_code`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;