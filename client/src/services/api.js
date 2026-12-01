import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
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
  updateProfile: (data) => API.put('/auth/profile', data),
  getProfiles: () => API.get('/auth/profiles'),
  selectProfile: (data) => API.post('/auth/select-profile', data),
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  resetPassword: (data) => API.post('/auth/reset-password', data)
};

export const roomAPI = {
  createRoom: (data) => API.post('/rooms/create', data),
  updateRoom: (data) => API.put('/rooms/update', data),
  joinRoom: (data) => API.post('/rooms/join', data),
  getCurrentRoom: () => API.get('/rooms/current'),
  getPendingRequests: () => API.get('/rooms/pending-requests'),
  approveJoinRequest: (userId) => API.post('/rooms/approve-request', { userId }),
  rejectJoinRequest: (userId) => API.post('/rooms/reject-request', { userId }),
  cancelJoinRequest: () => API.post('/rooms/cancel-request'),
  leaveRoom: () => API.post('/rooms/leave'),
  removeMember: (memberId) => API.delete(`/rooms/members/${memberId}`),
  transferAdmin: (newAdminId) => API.put('/rooms/transfer-admin', { newAdminId })
};

export const feedbackAPI = {
  submitFeedback: (data) => API.post('/feedback', data)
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

export const savingAPI = {
  getSavings: (params) => API.get('/savings', { params }),
  createSaving: (data) => API.post('/savings', data),
  updateSaving: (id, data) => API.put(`/savings/${id}`, data),
  deleteSaving: (id) => API.delete(`/savings/${id}`)
};

export default API;
