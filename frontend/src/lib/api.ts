import axios, { AxiosInstance } from 'axios';

const API_BASE = '/api';
const CHAT_BASE = '/v1';

class ApiClient {
  private adminApi: AxiosInstance;
  private clientApi: AxiosInstance;

  constructor() {
    this.adminApi = axios.create({ baseURL: API_BASE });
    this.clientApi = axios.create({ baseURL: API_BASE });

    this.adminApi.interceptors.request.use((config) => {
      const token = localStorage.getItem('admin_token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    });

    this.adminApi.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401) {
          localStorage.removeItem('admin_token');
          localStorage.removeItem('admin_user');
          window.location.href = '/login';
        }
        return Promise.reject(err);
      }
    );
  }

  setClientApiKey(key: string) {
    this.clientApi.defaults.headers['x-api-key'] = key;
  }

  // Auth
  async adminLogin(email: string, password: string) {
    const { data } = await this.adminApi.post('/auth/admin/login', { email, password });
    localStorage.setItem('admin_token', data.token);
    localStorage.setItem('admin_user', JSON.stringify(data.user));
    return data;
  }

  async adminSetup(email: string, password: string, name: string) {
    return this.adminApi.post('/auth/admin/setup', { email, password, name });
  }

  async validateApiKey(apiKey: string) {
    return this.clientApi.post('/auth/client/validate-key', { apiKey });
  }

  // Admin
  async getTenants(params?: any) {
    return this.adminApi.get('/admin/tenants', { params });
  }

  async getTenant(id: string) {
    return this.adminApi.get(`/admin/tenants/${id}`);
  }

  async createTenant(data: any) {
    return this.adminApi.post('/admin/tenants', data);
  }

  async updateTenant(id: string, data: any) {
    return this.adminApi.put(`/admin/tenants/${id}`, data);
  }

  async deleteTenant(id: string) {
    return this.adminApi.delete(`/admin/tenants/${id}`);
  }

  async getAdminUsage(params?: any) {
    return this.adminApi.get('/admin/usage', { params });
  }

  async getAdminStats() {
    return this.adminApi.get('/admin/stats');
  }

  async getTenantApiKeys(tenantId: string) {
    return this.adminApi.get(`/admin/api-keys/${tenantId}`);
  }

  async createTenantApiKey(tenantId: string, name?: string) {
    return this.adminApi.post(`/admin/api-keys/${tenantId}`, { name });
  }

  async revokeTenantApiKey(tenantId: string, keyId: string) {
    return this.adminApi.delete(`/admin/api-keys/${tenantId}/${keyId}`);
  }

  // Client
  async getClientUsage() {
    return this.clientApi.get('/client/usage');
  }

  async getClientConfig() {
    return this.clientApi.get('/client/config');
  }

  async updateClientConfig(data: any) {
    return this.clientApi.put('/client/config', data);
  }

  async getClientApiKeys() {
    return this.clientApi.get('/client/api-keys');
  }

  async createClientApiKey(name?: string) {
    return this.clientApi.post('/client/api-keys', { name });
  }

  async revokeClientApiKey(keyId: string) {
    return this.clientApi.delete(`/client/api-keys/${keyId}`);
  }

  async getDocuments() {
    return this.clientApi.get('/client/documents');
  }

  async uploadDocument(file: File, onProgress?: (progress: number) => void) {
    const formData = new FormData();
    formData.append('file', file);
    return this.clientApi.post('/client/documents', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
      },
    });
  }

  async deleteDocument(docId: string) {
    return this.clientApi.delete(`/client/documents/${docId}`);
  }

  async searchDocuments(docId: string, query: string) {
    return this.clientApi.post(`/client/documents/${docId}/search`, { query });
  }
}

export const api = new ApiClient();
