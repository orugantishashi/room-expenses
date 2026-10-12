import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add bearer token to requests if available
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

export const authAPI = {
  login: (credentials) => API.post('/auth/login', credentials),
  register: (userData) => API.post('/auth/register', userData),
  getMe: () => API.get('/auth/me'),
  getProfiles: () => API.get('/auth/profiles'),
  selectProfile: (data) => API.post('/auth/select-profile', data)
};

export const roomAPI = {
  createRoom: (data) => API.post('/rooms/create', data),
  joinRoom: (data) => API.post('/rooms/join', data),
  getCurrentRoom: () => API.get('/rooms/current')
};

export const expenseAPI = {
  getExpenses: (params) => API.get('/expenses', { params }),
  getExpenseById: (id) => API.get(`/expenses/${id}`),
  createExpense: (data) => API.post('/expenses', data),
  updateExpense: (id, data) => API.put(`/expenses/${id}`, data),
  deleteExpense: (id) => API.delete(`/expenses/${id}`)
};

export const dashboardAPI = {
  getDashboardData: (params) => API.get('/dashboard', { params })
};

export const budgetAPI = {
  getBudget: (params) => API.get('/budget', { params }),
  setBudget: (data) => API.post('/budget', data)
};

export const categoryAPI = {
  getCategories: () => API.get('/categories'),
  addCategory: (data) => API.post('/categories', data),
  deleteCategory: (id) => API.delete(`/categories/${id}`)
};

export const reminderAPI = {
  getReminders: () => API.get('/reminders'),
  createReminder: (data) => API.post('/reminders', data),
  togglePaid: (id) => API.put(`/reminders/${id}/toggle`),
  deleteReminder: (id) => API.delete(`/reminders/${id}`)
};

export default API;
