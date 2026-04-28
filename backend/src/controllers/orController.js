const orEngine = require('../services/orEngine');
const db = require('../config/database');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

const orController = {
  async generatePlan(req, res, next) {
    try {
      const { weekStart } = req.body;
      if (!weekStart) throw new SovereignError('weekStart is required', 400);
      const plan = await orEngine.generateWeeklyPlan(weekStart);
      logger.audit('OR_PLAN_GENERATED', req.user.id, { weekStart, plan_id: plan.plan_id });
      res.json(plan);
    } catch (err) {
      next(err);
    }
  },

  async getCurrentPlan(req, res, next) {
    try {
      const weekStart = req.query.weekStart || new Date().toISOString().slice(0, 10);
      const [plan] = await db.query(
        `SELECT pp.*, sk.sku_code FROM production_plan pp 
         JOIN sku_master sk ON pp.sku_id = sk.id 
         WHERE week_start = $1 ORDER BY sequence_order`,
        [weekStart]
      );
      res.json(plan || []);
    } catch (err) {
      next(err);
    }
  },

  async approvePlan(req, res, next) {
    try {
      const { id } = req.params;
      await db.query('UPDATE production_plan SET status = \'APPROVED\', approved_by = $1 WHERE id = $2', [req.user.id, id]);
      logger.audit('OR_PLAN_APPROVED', req.user.id, { plan_id: id });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  async getSafetyStock(req, res, next) {
    try {
      const [skus] = await db.query('SELECT id, sku_code FROM sku_master WHERE is_active = TRUE');
      const results = [];
      for (const sku of skus) {
        const ss = await orEngine.calculateSafetyStock(sku.id);
        results.push({ ...ss, sku_code: sku.sku_code });
      }
      res.json(results);
    } catch (err) {
      next(err);
    }
  },

  async getPendingRequisitions(req, res, next) {
    try {
      const [reqs] = await db.query(
        `SELECT pr.*, m.component_name FROM purchase_requisitions pr
         JOIN material_registry m ON pr.material_id = m.id
         WHERE pr.status = 'PENDING'`
      );
      res.json(reqs);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = orController;