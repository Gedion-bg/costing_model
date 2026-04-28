const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');

router.get('/balances', verifyToken, async (req, res, next) => {
  try {
    const { period } = req.query;
    if (!period) return res.status(400).json({ error: 'Period is required' });
    const db = require('../config/database');
    const [rows] = await db.query(
      `SELECT 
        m.id AS mapping_id,
        m.account_id,
        m.account_name,
        m.cost_pool,
        m.allocation_driver,
        m.is_active,
        COALESCE(g.balance, 0) AS balance
      FROM ledger_mappings m
      LEFT JOIN gl_balances g ON m.account_id = g.account_id AND g.period = $1
      ORDER BY m.account_id`,
      [period]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;