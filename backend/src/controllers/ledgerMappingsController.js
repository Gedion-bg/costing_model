const db = require('../config/database');

exports.getAll = async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, account_id, account_name, cost_pool, allocation_driver, is_active 
       FROM ledger_mappings 
       ORDER BY account_id`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};