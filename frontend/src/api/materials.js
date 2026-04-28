import apiClient from './client';

const materialsApi = {
  async getAll() {
    const response = await apiClient.get('/materials');
    return response.data;
  },
  async create(data) {
    const response = await apiClient.post('/materials', data);
    return response.data;
  },
  async update(id, data) {
    const response = await apiClient.put(`/materials/${id}`, data);
    return response.data;
  },
  async delete(id) {
    const response = await apiClient.delete(`/materials/${id}`);
    return response.data;
  },
};

export default materialsApi;