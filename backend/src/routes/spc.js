const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const spcService = require('../services/spcService');

router.use(verifyToken);

// Get pending anomalies for dashboard
router.get('/anomalies/pending', authorize('EXECUTIVE', 'FINANCE', 'PLANT'), async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const anomalies = await spcService.getPendingAnomalies(limit);
    res.json(anomalies);
  } catch (err) { next(err); }
});

// Acknowledge an anomaly
router.post('/anomalies/:id/acknowledge', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { notes } = req.body;
    await spcService.acknowledgeAnomaly(req.params.id, req.user.id, notes);
    res.json({ success: true });
  } catch (err) { next(err); }
});

// Get control chart data
router.get('/chart', authorize('EXECUTIVE', 'FINANCE', 'PLANT'), async (req, res, next) => {
  try {
    const { skuId, componentId, varianceType, months } = req.query;
    const data = await spcService.getControlChartData(skuId, componentId, varianceType, months || 12);
    res.json(data);
  } catch (err) { next(err); }
});

// Manually trigger refresh (admin)
router.post('/refresh', authorize('EXECUTIVE'), async (req, res, next) => {
  try {
    await spcService.refreshAllControlLimits();
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;