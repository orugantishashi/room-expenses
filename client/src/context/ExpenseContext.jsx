import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { dashboardAPI, expenseAPI, categoryAPI, reminderAPI } from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const ExpenseContext = createContext();

export const ExpenseProvider = ({ children }) => {
  const { room } = useAuth();
  
  // Initialize to current date (Month 1-12, Year)
  const todayDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState(todayDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(todayDate.getFullYear());
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, expenses, settlement, history, analytics, reminders, settings
  const [dashboardData, setDashboardData] = useState(() => {
    try {
      const d = localStorage.getItem('cached_dashboard');
      return d ? JSON.parse(d) : null;
    } catch {
      return null;
    }
  });
  const [expenses, setExpenses] = useState(() => {
    try {
      const e = localStorage.getItem('cached_expenses');
      return e ? JSON.parse(e) : [];
    } catch {
      return [];
    }
  });
  const [categories, setCategories] = useState(() => {
    try {
      const c = localStorage.getItem('cached_categories');
      return c ? JSON.parse(c) : [];
    } catch {
      return [];
    }
  });
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filter state for expense history
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [memberFilter, setMemberFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All'); // All, shared, personal
  const [sortBy, setSortBy] = useState('dateDesc');

  // Clear stale cached data if room changes to ensure immediate up-to-date values
  useEffect(() => {
    if (room?._id) {
      try {
        const lastRoom = localStorage.getItem('last_active_room_id');
        if (lastRoom && lastRoom !== room._id) {
          localStorage.removeItem('cached_dashboard');
          localStorage.removeItem('cached_expenses');
          localStorage.removeItem('cached_categories');
        }
        localStorage.setItem('last_active_room_id', room._id);
      } catch (e) {}
    }
  }, [room?._id]);

  // Debounce search term to prevent network request spam & UI lag
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 250);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  // Month Names Array
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Fetch Dashboard Data
  const fetchDashboard = useCallback(async () => {
    if (!room?._id) return;
    try {
      const res = await dashboardAPI.getDashboardData({ month: selectedMonth, year: selectedYear });
      if (res.data.success) {
        setDashboardData(res.data.data);
        try {
          localStorage.setItem('cached_dashboard', JSON.stringify(res.data.data));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Fetch dashboard error:', err);
    }
  }, [room?._id, selectedMonth, selectedYear]);

  // Fetch Expenses List
  const fetchExpenses = useCallback(async () => {
    if (!room?._id) return;
    try {
      setLoading(true);
      const res = await expenseAPI.getExpenses({
        month: selectedMonth,
        year: selectedYear,
        search: debouncedSearch,
        category: categoryFilter,
        paidBy: memberFilter,
        expenseType: typeFilter,
        sortBy
      });
      if (res.data.success) {
        setExpenses(res.data.data);
        if (categoryFilter === 'All' && memberFilter === 'All' && typeFilter === 'All' && !debouncedSearch) {
          try {
            localStorage.setItem('cached_expenses', JSON.stringify(res.data.data));
          } catch (e) {}
        }
      }
    } catch (err) {
      console.error('Fetch expenses error:', err);
    } finally {
      setLoading(false);
    }
  }, [room?._id, selectedMonth, selectedYear, debouncedSearch, categoryFilter, memberFilter, typeFilter, sortBy]);

  // Fetch Categories
  const fetchCategories = useCallback(async () => {
    if (!room?._id) return;
    try {
      const res = await categoryAPI.getCategories();
      if (res.data.success) {
        setCategories(res.data.data);
        try {
          localStorage.setItem('cached_categories', JSON.stringify(res.data.data));
        } catch (e) {}
      }
    } catch (err) {
      console.error('Fetch categories error:', err);
    }
  }, [room?._id]);

  // Fetch Reminders
  const fetchReminders = useCallback(async () => {
    if (!room?._id) return;
    try {
      const res = await reminderAPI.getReminders();
      if (res.data.success) {
        setReminders(res.data.data);
      }
    } catch (err) {
      console.error('Fetch reminders error:', err);
    }
  }, [room?._id]);

  // 1. Initial Room Setup: fetch categories & reminders only when room changes
  useEffect(() => {
    if (room?._id) {
      fetchCategories();
      fetchReminders();
    }
  }, [room?._id, fetchCategories, fetchReminders]);

  // 2. Dashboard fetch: only on room, month, or year change
  useEffect(() => {
    if (room?._id) {
      fetchDashboard();
    }
  }, [room?._id, selectedMonth, selectedYear, fetchDashboard]);

  // 3. Expenses fetch: on month, year, or filter changes
  useEffect(() => {
    if (room?._id) {
      fetchExpenses();
    }
  }, [room?._id, selectedMonth, selectedYear, debouncedSearch, categoryFilter, memberFilter, typeFilter, sortBy, fetchExpenses]);

  // 4. Stable Socket.IO Listener: registered ONCE per room connection
  const refreshRef = useRef();
  refreshRef.current = () => {
    fetchDashboard();
    fetchExpenses();
    fetchCategories();
    fetchReminders();
  };

  useEffect(() => {
    if (!room?._id) return;
    const socket = getSocket();

    const handleRealtimeUpdate = () => {
      if (refreshRef.current) {
        refreshRef.current();
      }
    };

    socket.on('expense:created', handleRealtimeUpdate);
    socket.on('expense:updated', handleRealtimeUpdate);
    socket.on('expense:deleted', handleRealtimeUpdate);
    socket.on('budget:updated', handleRealtimeUpdate);
    socket.on('budget:alert', handleRealtimeUpdate);
    socket.on('category:created', handleRealtimeUpdate);
    socket.on('category:deleted', handleRealtimeUpdate);
    socket.on('reminder:created', handleRealtimeUpdate);
    socket.on('reminder:updated', handleRealtimeUpdate);
    socket.on('reminder:deleted', handleRealtimeUpdate);
    // On socket reconnect / connect, re-sync all ledger figures
    socket.on('connect', handleRealtimeUpdate);
    socket.on('reconnect', handleRealtimeUpdate);

    // Auto-refresh when tab gains focus, window becomes visible, or network comes back online
    const handleFocus = () => {
      if (refreshRef.current) {
        refreshRef.current();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && refreshRef.current) {
        refreshRef.current();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleFocus);

    return () => {
      socket.off('expense:created', handleRealtimeUpdate);
      socket.off('expense:updated', handleRealtimeUpdate);
      socket.off('expense:deleted', handleRealtimeUpdate);
      socket.off('budget:updated', handleRealtimeUpdate);
      socket.off('budget:alert', handleRealtimeUpdate);
      socket.off('category:created', handleRealtimeUpdate);
      socket.off('category:deleted', handleRealtimeUpdate);
      socket.off('reminder:created', handleRealtimeUpdate);
      socket.off('reminder:updated', handleRealtimeUpdate);
      socket.off('reminder:deleted', handleRealtimeUpdate);
      socket.off('connect', handleRealtimeUpdate);
      socket.off('reconnect', handleRealtimeUpdate);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleFocus);
    };
  }, [room?._id]);

  // Periodic background sync every 60s while tab is visible
  useEffect(() => {
    if (!room?._id) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible' && refreshRef.current) {
        refreshRef.current();
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [room?._id]);

  // Handle Month Navigation
  const changeMonth = (direction) => {
    if (direction === 'prev') {
      if (selectedMonth === 1) {
        setSelectedMonth(12);
        setSelectedYear(prev => prev - 1);
      } else {
        setSelectedMonth(prev => prev - 1);
      }
    } else if (direction === 'next') {
      if (selectedMonth === 12) {
        setSelectedMonth(1);
        setSelectedYear(prev => prev + 1);
      } else {
        setSelectedMonth(prev => prev + 1);
      }
    }
  };

  const openAddModal = (expenseToEdit = null) => {
    setEditingExpense(expenseToEdit);
    setIsAddModalOpen(true);
  };

  const closeAddModal = () => {
    setEditingExpense(null);
    setIsAddModalOpen(false);
  };

  const saveExpense = async (expenseData) => {
    try {
      let res;
      if (editingExpense) {
        res = await expenseAPI.updateExpense(editingExpense._id, expenseData);
      } else {
        res = await expenseAPI.createExpense(expenseData);
      }
      if (res.data && (res.data.success || res.data.expense)) {
        const savedExpense = res.data.data || res.data.expense;
        if (savedExpense && savedExpense.date) {
          const expDate = new Date(savedExpense.date);
          if (!isNaN(expDate.getTime())) {
            const expMonth = expDate.getMonth() + 1;
            const expYear = expDate.getFullYear();
            if (expMonth !== selectedMonth || expYear !== selectedYear) {
              setSelectedMonth(expMonth);
              setSelectedYear(expYear);
            }
          }
        }
        await Promise.all([fetchDashboard(), fetchExpenses()]);
        closeAddModal();
        return { success: true, data: savedExpense };
      }
      return { success: false, message: res.data?.message || 'Failed to save expense' };
    } catch (err) {
      console.error('Save expense error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to save expense';
      return { success: false, message: msg };
    }
  };

  const deleteExpense = async (id) => {
    try {
      const res = await expenseAPI.deleteExpense(id);
      if (res.data.success) {
        fetchDashboard();
        fetchExpenses();
        return { success: true };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to delete expense' };
    }
  };

  return (
    <ExpenseContext.Provider
      value={{
        selectedMonth,
        selectedYear,
        monthNames,
        changeMonth,
        setSelectedMonth,
        setSelectedYear,
        currencySymbol,
        setCurrencySymbol,
        activeTab,
        setActiveTab,
        dashboardData,
        expenses,
        categories,
        reminders,
        loading,
        searchTerm,
        setSearchTerm,
        categoryFilter,
        setCategoryFilter,
        memberFilter,
        setMemberFilter,
        typeFilter,
        setTypeFilter,
        sortBy,
        setSortBy,
        isAddModalOpen,
        openAddModal,
        closeAddModal,
        editingExpense,
        saveExpense,
        deleteExpense,
        refreshData: () => {
          fetchDashboard();
          fetchExpenses();
          fetchCategories();
          fetchReminders();
        }
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = () => useContext(ExpenseContext);
