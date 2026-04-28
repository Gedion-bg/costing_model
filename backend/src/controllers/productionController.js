const db = require('../config/database');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

const productionController = {
  /**
   * POST /api/v1/production-logs
   * Save daily machine minutes / production data.
   */
  async createLog(req, res, next) {
    try {
      const { log_date, entries } = req.body;
      
      if (!log_date || !entries || typeof entries !== 'object') {
        throw new SovereignError('log_date and entries object are required', 400);
      }

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();

        for (const [skuId, minutes] of Object.entries(entries)) {
          if (!minutes || isNaN(minutes)) continue;

          // Convert minutes to volume using BPH (Bottles Per Hour)
          const [skuRows] = await conn.query(
            'SELECT bph FROM sku_master WHERE id = $1',
            [skuId]
          );
          const bph = skuRows[0]?.bph;
          if (!bph) continue;

          const volume = Math.round((parseFloat(minutes) / 60) * bph);

          // Insert into production_logs
          // For simplicity, we're only tracking preforms as a proxy; other fields optional
          await conn.query(
            `INSERT INTO production_logs 
             (log_date, sku_id, bottles_produced, preforms_issued, film_issued_kg, caps_issued)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [log_date, skuId, volume, volume, 0, volume] // Placeholder actuals; to be refined later
          );
        }

        await conn.commit();
        logger.audit('PRODUCTION_LOG_SAVED', req.user.id, { log_date, skus: Object.keys(entries) });
        res.status(201).json({ message: 'Production log saved successfully' });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    } catch (err) {
      next(err);
    }
  },
};

module.exports = productionController;