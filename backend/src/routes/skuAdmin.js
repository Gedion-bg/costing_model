const express = require('express');
const router = express.Router();
const { verifyToken, authorize } = require('../middleware/auth');
const db = require('../config/database');

// Update selling price or other SKU fields
router.put('/:id', verifyToken, authorize('EXECUTIVE', 'FINANCE', 'PLANT'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { selling_price, bph, changeover_time_mins } = req.body;
    const updates = {};
    if (selling_price !== undefined) updates.selling_price = selling_price;
    if (bph !== undefined) updates.bph = bph;
    if (changeover_time_mins !== undefined) updates.changeover_time_mins = changeover_time_mins;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    const setClause = Object.keys(updates).map((key, i) => `${key} = $${i + 1}`).join(', ');
    const values = [...Object.values(updates), id];
    await db.query(`UPDATE sku_master SET ${setClause} WHERE id = $${values.length}`, values);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;