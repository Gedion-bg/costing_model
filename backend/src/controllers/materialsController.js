const db = require('../config/database');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

const materialsController = {
  async getAll(req, res, next) {
    try {
      const [rows] = await db.query(
        `SELECT id, component_id, component_name, base_unit_cost, currency_code, unit, effective_date, expiry_date, source 
         FROM material_registry 
         WHERE effective_date <= CURRENT_DATE AND (expiry_date IS NULL OR expiry_date >= CURRENT_DATE)
         ORDER BY component_id`
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  },

  async getById(req, res, next) {
    try {
      const [rows] = await db.query('SELECT * FROM material_registry WHERE id = $1', [req.params.id]);
      if (!rows.length) throw new SovereignError('Material not found', 404);
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  },

  async create(req, res, next) {
    try {
      const { component_id, component_name, base_unit_cost, unit, effective_date, source } = req.body;
      const [result] = await db.query(
        `INSERT INTO material_registry (component_id, component_name, base_unit_cost, unit, effective_date, source) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [component_id, component_name, base_unit_cost, unit, effective_date, source]
      );
      logger.audit('MATERIAL_CREATED', req.user.id, { id: result.insertId, component_id });
      res.status(201).json({ id: result.insertId });
    } catch (err) {
      next(err);
    }
  },

  async update(req, res, next) {
    try {
      const { component_name, base_unit_cost, unit, effective_date, expiry_date, source } = req.body;
      // Fetch old value for audit
      const [oldRows] = await db.query('SELECT * FROM material_registry WHERE id = $1', [req.params.id]);
      if (!oldRows.length) throw new SovereignError('Material not found', 404);

      await db.query(
        `UPDATE material_registry SET component_name=$1, base_unit_cost=$2, unit=$3, effective_date=$4, expiry_date=$5, source=$6 WHERE id=$7`,
        [component_name, base_unit_cost, unit, effective_date, expiry_date, source, req.params.id]
      );
      logger.audit('MATERIAL_UPDATED', req.user.id, { id: req.params.id, old: oldRows[0], new: req.body });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },

  async delete(req, res, next) {
    try {
      // Check if material is used in any BOM
      const [bomRows] = await db.query('SELECT id FROM bom_definitions WHERE material_id = $1 LIMIT 1', [req.params.id]);
      if (bomRows.length) throw new SovereignError('Cannot delete material used in BOM recipes', 400);

      await db.query('DELETE FROM material_registry WHERE id = $1', [req.params.id]);
      logger.audit('MATERIAL_DELETED', req.user.id, { id: req.params.id });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = materialsController;