const { Decimal } = require('decimal.js');
const costingEngine = require('../src/services/costingEngine');

// Mock the database queries
jest.mock('../src/services/costingQueries', () => ({
  getSKU: jest.fn(),
  getBOMWithPrices: jest.fn(),
  getGLBalancesForPeriod: jest.fn(),
  getMachineMinutes: jest.fn(),
  getTotalMachineMinutes: jest.fn(),
  getChangeoverMinutes: jest.fn(),
  getChannelWeights: jest.fn(),
  getAllSKUs: jest.fn(),
}));

const costingQueries = require('../src/services/costingQueries');

describe('CostingEngine – Core Mathematical Functions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateDirectMaterial', () => {
    test('calculates DM with no shock and standard waste', async () => {
      const bomItems = [
        {
          component_id: 'PF-200',
          component_name: 'Preform 2.0L (40g)',
          base_unit_cost: 2.80,
          quantity_required: 1.0,
          wastage_buffer: 0.02,
        },
        {
          component_id: 'CAP-STD',
          component_name: 'Cap 28mm',
          base_unit_cost: 0.45,
          quantity_required: 1.0,
          wastage_buffer: 0.01,
        },
      ];

      const result = await costingEngine.calculateDirectMaterial(bomItems, 0);
      // Preform: 2.80 * 1 * 1.02 = 2.856
      // Cap: 0.45 * 1 * 1.01 = 0.4545
      // Total = 3.3105
      expect(result.toNumber()).toBeCloseTo(3.3105, 4);
    });

    test('applies shock index only to preform (PET) materials', async () => {
      const bomItems = [
        {
          component_id: 'PF-200',
          component_name: 'Preform 2.0L (40g)',
          base_unit_cost: 2.80,
          quantity_required: 1.0,
          wastage_buffer: 0.02,
        },
        {
          component_id: 'CAP-STD',
          component_name: 'Cap 28mm',
          base_unit_cost: 0.45,
          quantity_required: 1.0,
          wastage_buffer: 0.01,
        },
      ];

      const result = await costingEngine.calculateDirectMaterial(bomItems, 0.25);
      // Preform price becomes 2.80 * 1.25 = 3.50
      // Preform cost: 3.50 * 1 * 1.02 = 3.57
      // Cap unchanged: 0.45 * 1 * 1.01 = 0.4545
      // Total = 4.0245
      expect(result.toNumber()).toBeCloseTo(4.0245, 4);
    });

    test('returns zero for empty BOM', async () => {
      const result = await costingEngine.calculateDirectMaterial([], 0);
      expect(result.toNumber()).toBe(0);
    });
  });

  describe('calculateDirectLabour', () => {
    test('allocates DL based on machine minutes', async () => {
      const glBalances = [
        { cost_pool: 'DL', balance: 562500 },
      ];
      const skuMachineMinutes = 2526.3;
      const totalMachineMinutes = 10000;
      const volume = 400000;

      const result = await costingEngine.calculateDirectLabour(
        glBalances, skuMachineMinutes, totalMachineMinutes, volume
      );
      // Expected: 562500 * (2526.3 / 10000) / 400000 = 0.3553...
      expect(result.toNumber()).toBeCloseTo(0.3553, 4);
    });

    test('returns zero when totalMachineMinutes is zero', async () => {
      const glBalances = [{ cost_pool: 'DL', balance: 1000 }];
      const result = await costingEngine.calculateDirectLabour(glBalances, 100, 0, 1000);
      expect(result.toNumber()).toBe(0);
    });
  });

  describe('calculateFactoryOverhead', () => {
    test('allocates FO using machine + changeover minutes', async () => {
      const glBalances = [
        { cost_pool: 'FO', balance: 570000 },
      ];
      const skuMachineMinutes = 2526.3;
      const totalChangeoverMinutes = 240;
      const totalAllocationBase = 10240;
      const volume = 400000;

      const result = await costingEngine.calculateFactoryOverhead(
        glBalances, skuMachineMinutes, totalChangeoverMinutes, totalAllocationBase, volume
      );
      // SKU allocation minutes = 2526.3 + 240 = 2766.3
      // Share = 2766.3 / 10240 ≈ 0.2701
      // FO for SKU = 570000 * 0.2701 = 153,981.45
      // Per unit = 153,981.45 / 400,000 = 0.38495...
      expect(result.toNumber()).toBeCloseTo(0.385, 3);
    });
  });

  describe('calculateSKUCost', () => {
    test('full integration test with mocked dependencies', async () => {
      // Setup mocks
      costingQueries.getSKU.mockResolvedValue({ id: 1, sku_code: '2.0L', bph: 9500 });
      costingQueries.getBOMWithPrices.mockResolvedValue([
        { component_id: 'PF-200', base_unit_cost: 2.80, quantity_required: 1.0, wastage_buffer: 0.02 },
        { component_id: 'CAP-STD', base_unit_cost: 0.45, quantity_required: 1.0, wastage_buffer: 0.01 },
      ]);
      costingQueries.getGLBalancesForPeriod.mockResolvedValue([
        { cost_pool: 'DL', balance: 562500 },
        { cost_pool: 'FO', balance: 570000 },
        { cost_pool: 'SD', balance: 320000 },
        { cost_pool: 'ADMIN', balance: 475000 },
      ]);
      costingQueries.getMachineMinutes.mockResolvedValue({ machineMinutes: 2526.3, volume: 400000 });
      costingQueries.getTotalMachineMinutes.mockResolvedValue(10000);
      costingQueries.getChangeoverMinutes.mockResolvedValue(240);
      costingQueries.getChannelWeights.mockResolvedValue({ totalWeight: 1.3 });
      costingQueries.getAllSKUs.mockResolvedValue([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]);

      const result = await costingEngine.calculateSKUCost(1, '2026-01-01');

      expect(result.sku_id).toBe(1);
      expect(result.total_cost).toBeGreaterThan(0);
      expect(result.breakdown).toHaveProperty('direct_material');
      expect(result.breakdown).toHaveProperty('direct_labor');
      expect(result.breakdown).toHaveProperty('factory_overhead');
      expect(result.breakdown).toHaveProperty('selling_distribution');
      expect(result.breakdown).toHaveProperty('admin_overhead');
    });
  });
});