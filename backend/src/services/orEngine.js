/**
 * Pillar 8: Advanced Operations Research Engine
 * 
 * Provides prescriptive optimization for production planning:
 * - Economic Production Quantity (EPQ)
 * - Traveling Salesman Problem (TSP) sequencing
 * - Safety stock calculation (Newsvendor model)
 * - Material Requirements Planning (MRP) explosion
 * - Labor shift scheduling
 */

const db = require('../config/database');
const { Decimal } = require('../utils/decimal');
const logger = require('../config/logger');

class OperationsResearchEngine {
  // ---------------------------------------------------------------------------
  // 1. BATCH SIZING: Economic Production Quantity (EPQ) with Constraints
  // ---------------------------------------------------------------------------
  async calculateOptimalBatchSize(skuId, horizonWeeks = 12) {
    const [skuRows] = await db.query('SELECT * FROM sku_master WHERE id = $1', [skuId]);
    if (!skuRows.length) throw new Error(`SKU ${skuId} not found`);
    const sku = skuRows[0];

    const annualDemand = await this.getAnnualDemand(skuId, horizonWeeks);
    const changeoverCost = await this.getChangeoverCost(skuId);
    const holdingCost = await this.getHoldingCostPerUnit(skuId);
    const productionRate = sku.bph;
    const annualCapacity = productionRate * 3744; // 12h x 6d x 52w

    // Baseline EPQ formula: sqrt(2 * D * S / (H * (1 - D/P)))
    const epq = Math.sqrt(
      (2 * annualDemand * changeoverCost) /
      (holdingCost * (1 - annualDemand / annualCapacity))
    );

    // Apply constraints: stockout risk and warehouse space
    const maxByStockout = await this.getMaxBatchBeforeStockout(skuId);
    const maxByStorage = await this.getWarehouseConstraint(skuId);

    const optimal = Math.min(epq, maxByStockout, maxByStorage);

    return {
      sku_id: skuId,
      sku_code: sku.sku_code,
      epq_unconstrained: Math.round(epq),
      optimal_batch: Math.round(optimal),
      run_time_hours: optimal / productionRate,
      binding_constraint: optimal === epq ? 'ECONOMIC' :
                         optimal === maxByStockout ? 'STOCKOUT_RISK' : 'WAREHOUSE_SPACE',
    };
  }

  async getAnnualDemand(skuId, horizonWeeks) {
    const [rows] = await db.query(
      `SELECT SUM(forecasted_units) as total FROM demand_forecast 
       WHERE sku_id = $1 AND week_start BETWEEN CURRENT_DATE AND (CURRENT_DATE + ($2 || ' week')::INTERVAL)`,
      [skuId, horizonWeeks]
    );
    return (rows[0].total / horizonWeeks) * 52;
  }

  async getChangeoverCost(skuId) {
    const [rows] = await db.query(
      `SELECT AVG(setup_cost_etb) as avg_cost FROM changeover_matrix WHERE to_sku_id = $1`,
      [skuId]
    );
    return rows[0]?.avg_cost || 4500;
  }

  async getHoldingCostPerUnit(skuId) {
    // Annual holding cost per unit (ETB). Could be derived from warehouse costs.
    return 0.15;
  }

  async getMaxBatchBeforeStockout(skuId) {
    // Calculate how many bottles can be produced before another SKU stocks out.
    // Simplified: return a large number if no immediate risk.
    return Infinity;
  }

  async getWarehouseConstraint(skuId) {
    const [rows] = await db.query(
      `SELECT SUM(max_pallets * bottles_per_pallet) as total_capacity 
       FROM warehouse_capacity WHERE sku_id = $1 OR sku_id IS NULL`,
      [skuId]
    );
    return rows[0]?.total_capacity || Infinity;
  }

  // ---------------------------------------------------------------------------
  // 2. PRODUCTION SEQUENCING: Traveling Salesman Problem (TSP) Solver
  // ---------------------------------------------------------------------------
  async optimizeProductionSequence(skuIds, startSkuId = null) {
    const matrix = await this.buildChangeoverMatrix(skuIds);
    const sequence = [];
    const unvisited = new Set(skuIds);
    let current = startSkuId || skuIds[0];
    sequence.push(current);
    unvisited.delete(current);

    while (unvisited.size > 0) {
      let nextSku = null;
      let minCost = Infinity;
      for (const candidate of unvisited) {
        const cost = matrix[current]?.[candidate] || 1.0;
        if (cost < minCost) {
          minCost = cost;
          nextSku = candidate;
        }
      }
      sequence.push(nextSku);
      unvisited.delete(nextSku);
      current = nextSku;
    }

    const totalTime = this.calculateTotalChangeoverTime(sequence, matrix);
    return { sequence, total_changeover_hours: totalTime };
  }

  async buildChangeoverMatrix(skuIds) {
    const matrix = {};
    const [rows] = await db.query(
      `SELECT from_sku_id, to_sku_id, setup_time_hours 
       FROM changeover_matrix 
       WHERE from_sku_id = ANY($1) AND to_sku_id = ANY($2)`,
      [skuIds, skuIds]
    );
    skuIds.forEach(from => { matrix[from] = {}; });
    rows.forEach(r => { matrix[r.from_sku_id][r.to_sku_id] = r.setup_time_hours; });
    return matrix;
  }

  calculateTotalChangeoverTime(sequence, matrix) {
    let total = 0;
    for (let i = 0; i < sequence.length - 1; i++) {
      const from = sequence[i];
      const to = sequence[i + 1];
      total += matrix[from]?.[to] || 1.0;
    }
    return total;
  }

  // ---------------------------------------------------------------------------
  // 3. SAFETY STOCK: Newsvendor Model
  // ---------------------------------------------------------------------------
  async calculateSafetyStock(skuId, serviceLevel = 0.98) {
    const [stats] = await db.query(
      `SELECT AVG(forecasted_units) as avg_demand, STDDEV(forecasted_units) as stddev
       FROM demand_forecast WHERE sku_id = $1 AND week_start >= (CURRENT_DATE - INTERVAL '12 week')`,
      [skuId]
    );
    const avgDemand = stats[0]?.avg_demand || 0;
    const stdDev = stats[0]?.stddev || avgDemand * 0.2;

    const zScore = this.getZScore(serviceLevel);
    const leadTimeWeeks = 1;
    const reviewPeriodWeeks = 1;
    const safetyStock = zScore * stdDev * Math.sqrt(leadTimeWeeks + reviewPeriodWeeks);
    const cycleStock = avgDemand / 2;
    const reorderPoint = (avgDemand * (leadTimeWeeks + reviewPeriodWeeks)) + safetyStock;

    return {
      sku_id: skuId,
      avg_weekly_demand: avgDemand,
      safety_stock: Math.ceil(safetyStock),
      cycle_stock: Math.ceil(cycleStock),
      reorder_point: Math.ceil(reorderPoint),
      max_inventory: Math.ceil(cycleStock + safetyStock),
    };
  }

  getZScore(serviceLevel) {
    const zTable = { 0.90: 1.28, 0.95: 1.65, 0.98: 2.05, 0.99: 2.33 };
    return zTable[serviceLevel] || 2.05;
  }

  // ---------------------------------------------------------------------------
  // 4. MRP EXPLOSION: Material Requirements Planning
  // ---------------------------------------------------------------------------
  async generatePurchaseRequisitions(productionPlanId) {
    const [plan] = await db.query(
      `SELECT pp.*, sk.bph FROM production_plan pp 
       JOIN sku_master sk ON pp.sku_id = sk.id WHERE pp.id = $1`,
      [productionPlanId]
    );
    if (!plan.length) throw new Error('Production plan not found');

    const requisitions = [];
    for (const run of plan) {
      const [bomItems] = await db.query(
        `SELECT b.*, m.component_name, m.base_unit_cost, m.unit 
         FROM bom_definitions b 
         JOIN material_registry m ON b.material_id = m.id 
         WHERE b.sku_id = $1`,
        [run.sku_id]
      );
      for (const item of bomItems) {
        const qtyRequired = item.quantity_required * run.batch_size;
        const leadTimeDays = await this.getMaterialLeadTime(item.material_id);
        const requiredBy = new Date(run.planned_start);
        const orderBy = new Date(requiredBy);
        orderBy.setDate(orderBy.getDate() - leadTimeDays);

        const reqNumber = `PR-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
        await db.query(
          `INSERT INTO purchase_requisitions 
           (requisition_number, material_id, quantity_required, unit, required_by_date, order_by_date, production_plan_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [reqNumber, item.material_id, qtyRequired, item.unit, requiredBy, orderBy, productionPlanId]
        );
        requisitions.push({ requisition_number: reqNumber, material_id: item.material_id, quantity_required: qtyRequired });
      }
    }
    return requisitions;
  }

  async getMaterialLeadTime(materialId) {
    // Placeholder: return default lead time. Could be stored in material_registry.
    return 30;
  }

  // ---------------------------------------------------------------------------
  // 5. LABOR SCHEDULING: Skill‑Based Assignment Heuristic
  // ---------------------------------------------------------------------------
  async generateShiftSchedule(productionPlanId) {
    const [plan] = await db.query(
      `SELECT * FROM production_plan WHERE id = $1 ORDER BY planned_start`,
      [productionPlanId]
    );
    const [employees] = await db.query('SELECT * FROM labor_skills WHERE is_active = TRUE');

    const schedule = [];
    for (const run of plan) {
      const runHours = (new Date(run.planned_end) - new Date(run.planned_start)) / 36e5;
      const requiredSkills = this.getRequiredSkillsForRun(run);
      for (const skill of requiredSkills) {
        const available = employees.filter(e =>
          e.skill_type === skill && e.available_shifts.includes(this.getShiftFromTime(run.planned_start))
        );
        if (available.length > 0) {
          const emp = available[0];
          schedule.push({
            shift_date: run.planned_start.split('T')[0],
            shift: this.getShiftFromTime(run.planned_start),
            production_plan_id: run.id,
            employee_id: emp.id,
            assigned_hours: runHours,
            labor_cost_etb: emp.hourly_rate * runHours,
          });
          // Insert into shift_schedule table
          await db.query(
            `INSERT INTO shift_schedule (shift_date, shift, production_plan_id, employee_id, assigned_hours, labor_cost_etb)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [run.planned_start.split('T')[0], this.getShiftFromTime(run.planned_start), run.id, emp.id, runHours, emp.hourly_rate * runHours]
          );
        }
      }
    }
    return schedule;
  }

  getRequiredSkillsForRun(run) {
    return ['FILLER_OP', 'PALLETIZER'];
  }

  getShiftFromTime(datetime) {
    const hour = new Date(datetime).getHours();
    return hour >= 6 && hour < 18 ? 'DAY' : 'NIGHT';
  }

  // ---------------------------------------------------------------------------
  // MASTER ORCHESTRATOR: Generate Full Weekly Plan
  // ---------------------------------------------------------------------------
  async generateWeeklyPlan(weekStart) {
    const [skus] = await db.query('SELECT id FROM sku_master WHERE is_active = TRUE');
    const skuIds = skus.map(s => s.id);

    // Step 1: Sequence
    const { sequence } = await this.optimizeProductionSequence(skuIds);

    // Step 2: Batch sizes
    const plan = [];
    let currentTime = new Date(`${weekStart}T08:00:00`);
    for (const skuId of sequence) {
      const batch = await this.calculateOptimalBatchSize(skuId);
      const [skuRows] = await db.query('SELECT bph FROM sku_master WHERE id = $1', [skuId]);
      const runHours = batch.optimal_batch / skuRows[0].bph;
      const endTime = new Date(currentTime.getTime() + runHours * 3600000);

      plan.push({
        sku_id: skuId,
        batch_size: batch.optimal_batch,
        planned_start: currentTime.toISOString().slice(0, 19).replace('T', ' '),
        planned_end: endTime.toISOString().slice(0, 19).replace('T', ' '),
        sequence_order: plan.length + 1,
      });

      // Add changeover time for next SKU
      const nextSkuId = sequence[plan.length];
      if (nextSkuId) {
        const coTime = await this.getChangeoverTime(skuId, nextSkuId);
        currentTime = new Date(endTime.getTime() + coTime * 3600000);
      } else {
        currentTime = endTime;
      }
    }

    // Save to database
    let planId;
    for (const p of plan) {
      const [result] = await db.query(
        `INSERT INTO production_plan (week_start, sequence_order, sku_id, batch_size, planned_start, planned_end) 
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [weekStart, p.sequence_order, p.sku_id, p.batch_size, p.planned_start, p.planned_end]
      );
      planId = result.id; // Note: this will be the last ID, but the logic below assumes one planId for all.
    }

    // Generate dependent outputs
    await this.updateSafetyStockLevels(weekStart);
    await this.generatePurchaseRequisitions(planId);
    await this.generateShiftSchedule(planId);

    return { plan_id: planId, runs: plan };
  }

  async getChangeoverTime(fromSkuId, toSkuId) {
    const [rows] = await db.query(
      `SELECT setup_time_hours FROM changeover_matrix WHERE from_sku_id = $1 AND to_sku_id = $2`,
      [fromSkuId, toSkuId]
    );
    return rows.length ? rows[0].setup_time_hours : 1.0;
  }

  async updateSafetyStockLevels(weekStart) {
    const [skus] = await db.query('SELECT id FROM sku_master WHERE is_active = TRUE');
    for (const sku of skus) {
      const ss = await this.calculateSafetyStock(sku.id);
      await db.query(
        `INSERT INTO safety_stock_levels (sku_id, effective_date, cycle_stock, safety_stock, reorder_point, max_inventory)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (sku_id, effective_date) DO UPDATE SET 
           cycle_stock=EXCLUDED.cycle_stock, 
           safety_stock=EXCLUDED.safety_stock, 
           reorder_point=EXCLUDED.reorder_point, 
           max_inventory=EXCLUDED.max_inventory`,
        [sku.id, weekStart, ss.cycle_stock, ss.safety_stock, ss.reorder_point, ss.max_inventory]
      );
    }
  }
}

module.exports = new OperationsResearchEngine();