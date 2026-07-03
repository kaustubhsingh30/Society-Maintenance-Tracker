import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

// Request Interceptor to add Auth Token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor to handle unauthorized error (logout)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Trigger a page reload to reset auth state
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Auth Endpoints
export const registerUser = (userData) => API.post('/api/auth/register', userData);
export const loginUser = (userData) => API.post('/api/auth/login', userData);

// Complaints Endpoints
export const createComplaint = (formData) => {
  return API.post('/api/complaints', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};
export const getMyComplaints = () => API.get('/api/complaints/mine');
export const getAllComplaints = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.category) params.append('category', filters.category);
  if (filters.status) params.append('status', filters.status);
  if (filters.from) params.append('from', filters.from);
  if (filters.to) params.append('to', filters.to);

  return API.get(`/api/complaints?${params.toString()}`);
};
export const updateComplaintStatus = (id, statusData) => API.patch(`/api/complaints/${id}/status`, statusData);
export const updateComplaintPriority = (id, priorityData) => API.patch(`/api/complaints/${id}/priority`, priorityData);

// Notices Endpoints
export const getNotices = () => API.get('/api/notices');
export const createNotice = (noticeData) => API.post('/api/notices', noticeData);

// Dashboard Endpoints
export const getDashboardMetrics = () => API.get('/api/dashboard');

export default API;
