import apiClient from './client';

const reconciliationApi = {
  async upload(file, period) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('period', period);
    const response = await apiClient.post('/reconciliation/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  async getSuspensePool() {
    const response = await apiClient.get('/reconciliation/suspense');
    return response.data;
  },

  async mapOrphan(suspenseId, accountId, costPool, allocationDriver) {
    const response = await apiClient.post('/reconciliation/map', {
      suspenseId,
      accountId,
      costPool,
      allocationDriver,
    });
    return response.data;
  },

  async getSummary(period) {
    const response = await apiClient.get('/reconciliation/summary', {
      params: { period },
    });
    return response.data;
  },
};

export default reconciliationApi;