// backend/src/routes/budget.js
const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const budgetService = require('../services/budgetService');

// Debug: Log to confirm methods exist
console.log('Budget Service methods:', Object.keys(budgetService));

router.use(verifyToken);

router.post('/targets', authorize('FINANCE', 'EXECUTIVE'), async (req, res, next) => {
  try {
    const { fiscalYear, skuId, costPool, amount } = req.body;
    await budgetService.setBudget(fiscalYear, skuId, costPool, amount, req.user.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

router.get('/targets', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { fiscalYear, skuId } = req.query;
    const budgets = await budgetService.getBudgets(fiscalYear, skuId);
    res.json(budgets);
  } catch (err) { next(err); }
});

router.get('/summary', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { period } = req.query;
    const summary = await budgetService.getBudgetSummary(period);
    res.json(summary);
  } catch (err) { next(err); }
});

router.get('/sku-variance', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { period } = req.query;
    const data = await budgetService.getSkuVarianceList(period);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/pool-variance', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { period } = req.query;
    const data = await budgetService.getPoolVarianceBreakdown(period);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/gl-drilldown', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { skuId, costPool, period } = req.query;
    const data = await budgetService.getGLDrilldown({ skuId, costPool, period });
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/forecast', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { fiscalYear, period } = req.query;
    const data = await budgetService.getYearEndForecast(fiscalYear, period);
    res.json(data);
  } catch (err) { next(err); }
});

router.get('/versions', authorize('FINANCE', 'EXECUTIVE'), async (req, res, next) => {
  try {
    const { fiscalYear } = req.query;
    const versions = await budgetService.getBudgetVersions(fiscalYear);
    res.json(versions);
  } catch (err) { next(err); }
});

router.get('/export/pdf', authorize('EXECUTIVE', 'FINANCE'), async (req, res, next) => {
  try {
    const { period } = req.query;
    const pdfBuffer = await budgetService.generateVarianceReportPDF(period);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Budget_Variance_Report_${period}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) { next(err); }
});

module.exports = router;