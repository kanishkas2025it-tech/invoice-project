import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  me: () => api.get('/auth/me'),
};

export const invoiceAPI = {
  upload: (formData) =>
    api.post('/invoices/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (params) => api.get('/invoices', { params }),
  getById: (id) => api.get(`/invoices/${id}`),
  updateStatus: (id, status, comments) =>
    api.put(`/invoices/${id}/status`, { status, comments }),
  reanalyze: (id) => api.post(`/invoices/${id}/analyze`),
};

export const dashboardAPI = {
  getStats: () => api.get('/dashboard/statistics'),
};

export const vendorAPI = {
  list: (search) => api.get('/vendors', { params: { search } }),
  getById: (id) => api.get(`/vendors/${id}`),
};

export const alertAPI = {
  list: (params) => api.get('/alerts', { params }),
  updateStatus: (id, status) => api.put(`/alerts/${id}`, { status }),
};

export const reportAPI = {
  exportFraudCSV: () => `${API_BASE_URL}/reports/fraud`,
  exportVendorCSV: () => `${API_BASE_URL}/reports/vendors`,
};

export const auditAPI = {
  getLogs: (limit = 100) => api.get('/audit/logs', { params: { limit } }),
};

export default api;
