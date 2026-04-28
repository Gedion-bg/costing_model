const db = require('../config/database');
const { SovereignError } = require('../middleware/errorHandler');
const logger = require('../config/logger');

const bomController = {
  /**
   * GET /api/v1/skus/:skuId/bom
   * Returns the full BOM recipe for a specific SKU.
   */
  async getBOMBySku(req, res, next) {
    try {
      const { skuId } = req.params;
      
      const [rows] = await db.query(
        `SELECT 
           b.id,
           b.quantity_required,
           b.wastage_buffer,
           b.unit,
           m.id AS material_id,
           m.component_id,
           m.component_name,
           m.base_unit_cost AS unit_cost,
           m.unit AS unit_of_measure
         FROM bom_definitions b
         JOIN material_registry m ON b.material_id = m.id
         WHERE b.sku_id = $1
         ORDER BY m.component_id`,
        [skuId]
      );

      // Transform to include calculated fields
      const recipe = rows.map(item => ({
        ...item,
        wastage_buffer: parseFloat(item.wastage_buffer) || 0,
        display_waste_percent: ((parseFloat(item.wastage_buffer) || 0) * 100).toFixed(1),
      }));

      res.json(recipe);
    } catch (err) {
      next(err);
    }
  },

  /**
   * PUT /api/v1/bom/:id
   * Updates a specific BOM item (quantity or waste factor).
   */
  async updateBOMItem(req, res, next) {
    try {
      const { id } = req.params;
      const { quantity_required, wastage_buffer } = req.body;

      // Fetch old values for audit
      const [oldRows] = await db.query('SELECT * FROM bom_definitions WHERE id = $1', [id]);
      if (!oldRows.length) {
        throw new SovereignError('BOM item not found', 404);
      }

      await db.query(
        `UPDATE bom_definitions 
         SET quantity_required = $1, wastage_buffer = $2
         WHERE id = $3`,
        [quantity_required, wastage_buffer, id]
      );

      logger.audit('BOM_UPDATED', req.user.id, {
        bom_id: id,
        old: oldRows[0],
        new: { quantity_required, wastage_buffer },
      });

      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = bomController;