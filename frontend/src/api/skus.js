import apiClient from './client';

const skusApi = {
  /**
   * Get all SKUs with basic info.
   */
  async getAll() {
    const response = await apiClient.get('/skus');
    return response.data;
  },

  /**
   * Get detailed cost breakdown for a specific SKU.
   */
  async getCostBreakdown(skuId, period, shockIndex = 0) {
    const response = await apiClient.get(`/skus/${skuId}/cost`, {
      params: { period, shockIndex },
    });
    return response.data;
  },

  /**
   * Simulate material shock across all SKUs.
   */
  async simulateShock(shockIndex, skuId = null, period = null) {
    const response = await apiClient.post('/simulate/shock', {
      shockIndex,
      skuId,
      period,
    });
    return response.data;
  },

  /**
   * Get predefined simulation scenarios.
   */
  async getScenarios() {
    const response = await apiClient.get('/simulate/scenarios');
    return response.data;
  },

  /**
   * Commit a price change (CEO only).
   */
  async commit(skuId, period, breakdown) {
    const response = await apiClient.post('/simulate/commit', {
      skuId,
      period,
      breakdown,
    });
    return response.data;
  },
};

export default skusApi;