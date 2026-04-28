const db = require('../config/database');
const parser = require('../services/parser');
const purityService = require('../services/purityService');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');
const crypto = require('crypto');

/**
 * Identify and quarantine unmapped accounts for a given period.
 */
async function quarantineUnmapped(period, conn) {
  await conn.query(
    `INSERT INTO suspense_pool (stg_entry_id, reason, resolution_status)
     SELECT e.id, 'Unmapped Account', 'PENDING'
     FROM stg_ledger_entries e
     LEFT JOIN ledger_mappings m ON e.account_id = m.account_id
     WHERE e.period = $1 AND m.account_id IS NULL`,
    [period]
  );
}

const reconciliationController = {
  /**
   * POST /api/v1/reconciliation/upload
   * Handles both:
   *   - multipart/form-data file upload (via multer)
   *   - JSON payload from preview‑and‑commit workflow
   */
  async upload(req, res, next) {
    const conn = await db.getConnection();
    try {
      let period, sourceFile, entries = [];

      // -------------------------------------------------------------
      // CASE 1: File upload (multipart/form-data)
      // -------------------------------------------------------------
      if (req.file) {
        period = req.body.period;
        if (!period) {
          throw new SovereignError('Period is required (YYYY-MM-01)', 400);
        }
        if (!/^\d{4}-\d{2}-01$/.test(period)) {
          throw new SovereignError('Period must be in format YYYY-MM-01', 400);
        }

        sourceFile = req.file.originalname;
        const mimetype = req.file.mimetype;

        logger.info(`Processing file upload: ${sourceFile} for period ${period}`);

        const { rows, indices } = parser.parseFile(req.file.buffer, mimetype);
        entries = parser.transformRows(rows, indices, period, sourceFile);
      }
      // -------------------------------------------------------------
      // CASE 2: JSON payload (preview + commit)
      // -------------------------------------------------------------
      else if (req.body.period && Array.isArray(req.body.entries)) {
        period = req.body.period;
        if (!/^\d{4}-\d{2}-01$/.test(period)) {
          throw new SovereignError('Period must be in format YYYY-MM-01', 400);
        }

        sourceFile = 'preview-commit';
        logger.info(`Processing JSON payload for period ${period}`);

        entries = req.body.entries.map(e => {
          const balance = parseFloat(e.balance);
          if (isNaN(balance)) throw new SovereignError(`Invalid balance for account ${e.account_id}`, 400);

          return {
            accountId: e.account_id,
            accountName: e.account_name || 'Unknown',
            balance: balance,
            rowHash: crypto.createHash('sha256')
              .update(`${e.account_id}|${period}|${balance}`)
              .digest('hex'),
          };
        });
      } else {
        throw new SovereignError('No file uploaded and no valid JSON payload provided', 400);
      }

      if (entries.length === 0) {
        throw new SovereignError('No valid ledger entries found', 400);
      }

      // -------------------------------------------------------------
      // DATABASE TRANSACTION
      // -------------------------------------------------------------
      await conn.beginTransaction();

      // 1. Clear old staging data for this period
      await conn.query('DELETE FROM stg_ledger_entries WHERE period = $1', [period]);

      // 2. Insert into staging table
      const insertStaging = `
        INSERT INTO stg_ledger_entries 
        (account_id, account_name, period, balance, source_file, row_hash)
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
      let insertedCount = 0;
      for (const entry of entries) {
        try {
          await conn.query(insertStaging, [
            entry.accountId,
            entry.accountName,
            period,
            entry.balance,
            sourceFile,
            entry.rowHash,
          ]);
          insertedCount++;
        } catch (err) {
          logger.warn(`Skipping duplicate row: ${entry.accountId}`, { hash: entry.rowHash });
        }
      }

      // 3. Promote mapped accounts to gl_balances
      await conn.query(
        `INSERT INTO gl_balances (account_id, period, balance)
         SELECT e.account_id, e.period, e.balance
         FROM stg_ledger_entries e
         JOIN ledger_mappings m ON e.account_id = m.account_id
         WHERE e.period = $1 AND m.cost_pool != 'EXCLUDE'
         ON CONFLICT (account_id, period) DO UPDATE SET balance = EXCLUDED.balance`,
        [period]
      );

      // 4. Quarantine unmapped accounts
      await quarantineUnmapped(period, conn);

      await conn.commit();

      logger.audit('RECONCILIATION_UPLOAD', req.user.id, {
        period,
        source: sourceFile,
        rows: insertedCount,
      });

      res.json({
        message: 'Data processed successfully',
        period,
        rows_imported: insertedCount,
      });
    } catch (err) {
      await conn.rollback();
      next(err);
    } finally {
      conn.release();
    }
  },

  /**
   * GET /api/v1/reconciliation/suspense
   */
  async getSuspensePool(req, res, next) {
    try {
      const [rows] = await db.query(`
        SELECT s.id, s.stg_entry_id, s.reason, s.resolution_status,
               e.account_id, e.account_name, e.period, e.balance
        FROM suspense_pool s
        JOIN stg_ledger_entries e ON s.stg_entry_id = e.id
        WHERE s.resolution_status = 'PENDING'
        ORDER BY e.account_id
      `);
      res.json(rows);
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/reconciliation/map
   */
  async mapOrphan(req, res, next) {
    try {
      const { suspenseId, accountId, costPool, allocationDriver } = req.body;

      if (!suspenseId || !accountId || !costPool) {
        throw new SovereignError('suspenseId, accountId, and costPool are required', 400);
      }

      const conn = await db.getConnection();
      try {
        await conn.beginTransaction();

        await conn.query(
          `INSERT INTO ledger_mappings (account_id, account_name, cost_pool, allocation_driver)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (account_id) DO UPDATE SET 
             cost_pool = EXCLUDED.cost_pool,
             allocation_driver = EXCLUDED.allocation_driver`,
          [accountId, 'Mapped from suspense', costPool, allocationDriver || null]
        );

        await conn.query(
          `UPDATE suspense_pool SET resolution_status = 'MAPPED', resolved_by = $1, resolved_at = NOW()
            WHERE id = $2`,
           [req.user.id, suspenseId]
        );

        await conn.commit();

        logger.audit('ORPHAN_MAPPED', req.user.id, { suspenseId, accountId, costPool });

        res.json({ message: 'Account mapped successfully' });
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

  /**
   * GET /api/v1/reconciliation/purity
   */
  async getPurity(req, res, next) {
    try {
      const { period } = req.query;
      if (!period) {
        throw new SovereignError('Period is required', 400);
      }

      const result = await purityService.checkAllPools(period);

      for (const pool of result.pools) {
        if (pool.breach) {
          await purityService.logBreach(period, pool.costPool, pool.variancePercent);
        }
      }

      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/reconciliation/summary (Enhanced for Gate G2)
   */
  async getSummary(req, res, next) {
    try {
      const { period } = req.query;
      if (!period) {
        throw new SovereignError('Period is required', 400);
      }

      const [totalRows] = await db.query(
        `SELECT SUM(ABS(balance)) as total_spend FROM stg_ledger_entries WHERE period = $1`,
        [period]
      );
      const totalSpend = totalRows[0]?.total_spend || 0;

      const [mappedRows] = await db.query(
        `SELECT SUM(ABS(e.balance)) as mapped_spend
         FROM stg_ledger_entries e
         JOIN ledger_mappings m ON e.account_id = m.account_id
         WHERE e.period = $1 AND m.cost_pool != 'EXCLUDE'`,
        [period]
      );
      const mappedSpend = mappedRows[0]?.mapped_spend || 0;

      const [suspenseRows] = await db.query(
        `SELECT SUM(ABS(e.balance)) as suspense_spend
         FROM suspense_pool s
         JOIN stg_ledger_entries e ON s.stg_entry_id = e.id
         WHERE e.period = $1 AND s.resolution_status = 'PENDING'`,
        [period]
      );
      const suspenseSpend = suspenseRows[0]?.suspense_spend || 0;

      const mappedPercent = totalSpend > 0 ? (mappedSpend / totalSpend) * 100 : 0;
      const suspensePercent = totalSpend > 0 ? (suspenseSpend / totalSpend) * 100 : 0;

      const purity = await purityService.checkAllPools(period);
      const gateG2Ready = (suspensePercent < 1) && purity.overallPure;

      res.json({
        period,
        total_gl_spend: totalSpend,
        mapped_spend: mappedSpend,
        suspense_spend: suspenseSpend,
        mapped_percent: mappedPercent,
        suspense_percent: suspensePercent,
        purity_status: suspensePercent < 1 ? 'PURE' : 'BREACH',
        purity,
        gate_g2_ready: gateG2Ready,
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/reconciliation/imports
   * Returns a summary of all import batches for the History tab.
   */
  async getImports(req, res, next) {
    try {
      const [rows] = await db.query(`
        SELECT 
          MIN(imported_at) AS import_date,
          period AS fiscal_period,
          source_file,
          COUNT(*) AS row_count,
          SUM(ABS(balance)) AS total_value,
          CASE 
            WHEN COUNT(*) = SUM(CASE WHEN EXISTS (
              SELECT 1 FROM ledger_mappings m WHERE m.account_id = e.account_id
            ) THEN 1 ELSE 0 END) THEN TRUE 
            ELSE FALSE 
          END AS is_mapped
        FROM stg_ledger_entries e
        GROUP BY period, source_file
        ORDER BY MIN(imported_at) DESC
        LIMIT 50
      `);
      
      res.json(rows);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = reconciliationController;