import React, { useState, useEffect, useCallback } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { savingAPI } from '../services/api';
import { getSocket } from '../services/socket';
import { LoadingScreen } from './LoadingScreen';
import {
  PiggyBank,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Calendar,
  Wallet,
  Tag,
  Trash2,
  Edit2,
  FileText,
  Filter,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Info
} from 'lucide-react';

export const SavingsView = () => {
  const { currencySymbol, selectedMonth, selectedYear, monthNames, setSelectedMonth, setSelectedYear } = useExpenses();
  const { user, room } = useAuth();

  const [savings, setSavings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Filter state
  const [scopeFilter, setScopeFilter] = useState('personal'); // 'personal', 'room', 'all'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all', 'credit', 'debit'
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal / Form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    type: 'credit',
    category: 'Emergency Fund',
    date: new Date().toISOString().split('T')[0],
    scope: 'personal',
    notes: ''
  });

  const categoriesList = [
    'Emergency Fund',
    'Monthly Pocket Savings',
    'Flat Maintenance Reserve',
    'Electricity / Rent Buffer',
    'Festival / Travel Goal',
    'Investment & Stocks',
    'Gadgets / Electronics',
    'General Savings'
  ];

  // Fetch savings (supports silent background refresh without hiding UI with LoadingScreen)
  const fetchSavingsData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }
    setErrorMsg('');
    try {
      const res = await savingAPI.getSavings({
        year: selectedYear,
        month: selectedMonth,
        scope: scopeFilter
      });
      if (res.data && res.data.success) {
        setSavings(res.data.data || []);
        setSummary(res.data.summary || null);
      }
    } catch (err) {
      console.error('Fetch savings error:', err);
      if (!silent) {
        setErrorMsg(err.response?.data?.message || 'Failed to fetch savings records.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [selectedYear, selectedMonth, scopeFilter]);

  useEffect(() => {
    fetchSavingsData(false);
  }, [fetchSavingsData]);

  // Real-time synchronization when savings entries are created/updated/deleted
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    let lastSavingsSync = Date.now();

    const handleSavingsSync = () => {
      lastSavingsSync = Date.now();
      fetchSavingsData(true);
    };

    socket.on('saving:created', handleSavingsSync);
    socket.on('saving:updated', handleSavingsSync);
    socket.on('saving:deleted', handleSavingsSync);
    socket.on('reconnect', handleSavingsSync);

    // Auto-refresh when tab gains focus or user returns to window on laptop (throttled)
    const handleFocus = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastSavingsSync < 15000) return;
      lastSavingsSync = now;
      fetchSavingsData(true);
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('online', handleFocus);

    return () => {
      socket.off('saving:created', handleSavingsSync);
      socket.off('saving:updated', handleSavingsSync);
      socket.off('saving:deleted', handleSavingsSync);
      socket.off('reconnect', handleSavingsSync);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('online', handleFocus);
    };
  }, [fetchSavingsData]);

  const fmt = (val) => {
    const num = Number(val || 0);
    return `${currencySymbol}${num.toLocaleString('en-IN')}`;
  };

  const handleOpenAdd = (entry = null) => {
    setErrorMsg('');
    setSuccessMsg('');
    if (entry) {
      setEditingId(entry._id);
      setFormData({
        title: entry.title || '',
        amount: entry.amount || '',
        type: entry.type || 'credit',
        category: entry.category || 'Emergency Fund',
        date: entry.date ? new Date(entry.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        scope: entry.scope || 'personal',
        notes: entry.notes || ''
      });
    } else {
      setEditingId(null);
      setFormData({
        title: '',
        amount: '',
        type: 'credit',
        category: 'Emergency Fund',
        date: new Date().toISOString().split('T')[0],
        scope: scopeFilter === 'room' ? 'room' : 'personal',
        notes: ''
      });
    }
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setErrorMsg('Please specify the reason / title for savings.');
      return;
    }
    if (!formData.amount || Number(formData.amount) <= 0) {
      setErrorMsg('Please enter a valid amount.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      if (editingId) {
        await savingAPI.updateSaving(editingId, formData);
        setSuccessMsg('Savings entry updated successfully!');
      } else {
        await savingAPI.createSaving(formData);
        setSuccessMsg('Savings entry recorded successfully!');
      }
      setShowAddModal(false);
      setEditingId(null);
      fetchSavingsData();
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this savings entry?')) return;
    try {
      await savingAPI.deleteSaving(id);
      setSuccessMsg('Savings entry removed.');
      fetchSavingsData();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to delete entry.');
    }
  };

  // Filtered entries in list
  const filteredSavings = savings.filter(item => {
    if (typeFilter !== 'all' && item.type !== typeFilter) return false;
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Top Banner Header */}
      <div className="unslop-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                <span>Savings & Reserves Ledger</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  Credit & Debit
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track personal savings goals, room reserve funds, deposits, and emergency withdraws.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Scope Selector */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setScopeFilter('personal')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                scopeFilter === 'personal'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
              }`}
            >
              My Savings
            </button>
            {room && (
              <button
                onClick={() => setScopeFilter('room')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  scopeFilter === 'room'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                }`}
              >
                Room Fund
              </button>
            )}
          </div>

          {/* Add Savings CTA */}
          <button
            onClick={() => handleOpenAdd()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-center gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Monthly & Annual Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Month Credits (Deposited / Saved) */}
        <div className="unslop-card rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {monthNames[selectedMonth - 1]} Saved (Credit)
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            +{fmt(summary?.monthCredit || 0)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Deposits into savings this month</p>
        </div>

        {/* Month Debits (Withdrawn / Spent from savings) */}
        <div className="unslop-card rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {monthNames[selectedMonth - 1]} Withdrawn (Debit)
            </span>
            <div className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 font-mono tabular-nums">
            -{fmt(summary?.monthDebit || 0)}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Funds withdrawn or used</p>
        </div>

        {/* Current Month Net Balance */}
        <div className="unslop-card rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {monthNames[selectedMonth - 1]} Net Balance
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-xl sm:text-2xl font-black font-mono tabular-nums ${
            (summary?.monthNet || 0) >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400'
          }`}>
            {(summary?.monthNet || 0) >= 0 ? `+${fmt(summary?.monthNet || 0)}` : `-${fmt(Math.abs(summary?.monthNet || 0))}`}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Net retained for {monthNames[selectedMonth - 1]}</p>
        </div>

        {/* Full Year Net Reserve */}
        <div className="unslop-card rounded-2xl p-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white dark:from-slate-950 dark:to-slate-900 border border-slate-700/80 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              {selectedYear} Total Net Savings
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tabular-nums">
            {(summary?.netYearSavings || 0) >= 0 ? `+${fmt(summary?.netYearSavings || 0)}` : `-${fmt(Math.abs(summary?.netYearSavings || 0))}`}
          </div>
          <p className="text-[11px] text-slate-400">
            Total In: <strong className="text-white">{fmt(summary?.totalYearCredit || 0)}</strong> | Out: <strong className="text-rose-300">{fmt(summary?.totalYearDebit || 0)}</strong>
          </p>
        </div>

      </div>

      {/* Filter & Controls Toolbar */}
      <div className="unslop-card rounded-2xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        
        {/* Month & Type Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Type Toggle */}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer font-bold ${
                typeFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              All Types
            </button>
            <button
              onClick={() => setTypeFilter('credit')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer font-bold ${
                typeFilter === 'credit'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600'
              }`}
            >
              Credits Only
            </button>
            <button
              onClick={() => setTypeFilter('debit')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer font-bold ${
                typeFilter === 'debit'
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-rose-600'
              }`}
            >
              Debits Only
            </button>
          </div>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
          >
            <option value="All">All Categories</option>
            {categoriesList.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Count info */}
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Showing <strong className="text-slate-900 dark:text-white">{filteredSavings.length}</strong> {filteredSavings.length === 1 ? 'transaction' : 'transactions'}
        </div>
      </div>

      {/* Main Transactions List */}
      <div className="space-y-3">
        {loading ? (
          <LoadingScreen message="Loading savings transactions and reserve ledger..." emoji="🏦" />
        ) : filteredSavings.length === 0 ? (
          <div className="unslop-card rounded-2xl p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-xl">
              🐷
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Savings Entries Logged for {monthNames[selectedMonth - 1]} {selectedYear}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Start building your personal reserve or flat emergency fund by recording your first credit or deposit.
            </p>
            <button
              onClick={() => handleOpenAdd()}
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Record First Saving</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredSavings.map((item) => {
              const isCredit = item.type === 'credit';
              const isOwner = user?._id === (item.user?._id || item.user);
              return (
                <div
                  key={item._id}
                  className="unslop-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-xs"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 ${
                      isCredit
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/80'
                        : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/80'
                    }`}>
                      {isCredit ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                    </div>

                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {item.title}
                        </span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                          isCredit
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20'
                        }`}>
                          {isCredit ? 'Credit / Deposit' : 'Debit / Withdrawal'}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {item.category}
                        </span>
                        {item.scope === 'room' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                            Room Shared Fund
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>{new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <span>•</span>
                        <span>Logged by {item.user?.name || 'Member'}</span>
                        {item.notes && (
                          <>
                            <span>•</span>
                            <span className="italic truncate max-w-xs">"{item.notes}"</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-13 sm:pl-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                    <span className={`text-base font-black font-mono tabular-nums ${
                      isCredit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {isCredit ? '+' : '-'}{fmt(item.amount)}
                    </span>

                    {isOwner && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenAdd(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ANNUAL FULL-YEAR SUMMARY TABLE (Month-wise Credit & Debit)
         ───────────────────────────────────────────────────────────── */}
      <div className="unslop-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-500" />
              <span>Full Year {selectedYear} Savings Breakdown & Annual Net Summary</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Month-by-month financial summary of all credits, debits, and balance trajectories.
            </p>
          </div>
          
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
            Total Net Reserve: <strong className="text-emerald-600 dark:text-emerald-400">{fmt(summary?.netYearSavings || 0)}</strong>
          </div>
        </div>

        {/* 12-Month Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 px-3">Month</th>
                <th className="py-2.5 px-3 text-right">Deposited (Credit)</th>
                <th className="py-2.5 px-3 text-right">Withdrawn (Debit)</th>
                <th className="py-2.5 px-3 text-right">Monthly Net</th>
                <th className="py-2.5 px-3 text-center">Entries</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {(summary?.monthlyStats || []).map((mStat) => {
                const isSelected = selectedMonth === mStat.month;
                const mName = monthNames[mStat.month - 1];
                return (
                  <tr
                    key={mStat.month}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/20 font-bold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-slate-900 dark:text-white">
                      <span className="font-semibold">{mName}</span> {selectedYear}
                      {isSelected && (
                        <span className="ml-1.5 text-[9px] uppercase px-1.5 py-0.2 rounded bg-emerald-500 text-white font-bold">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                      {mStat.credit > 0 ? `+${fmt(mStat.credit)}` : '₹0'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                      {mStat.debit > 0 ? `-${fmt(mStat.debit)}` : '₹0'}
                    </td>
                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${
                      mStat.net > 0 ? 'text-emerald-600 dark:text-emerald-400' : mStat.net < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
                    }`}>
                      {mStat.net > 0 ? `+${fmt(mStat.net)}` : mStat.net < 0 ? `-${fmt(Math.abs(mStat.net))}` : '₹0'}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-500 dark:text-slate-400 font-mono">
                      {mStat.count}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => setSelectedMonth(mStat.month)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {isSelected ? 'Viewing' : 'View'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {/* Table Footer Total Summary */}
            <tfoot>
              <tr className="border-t-2 border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 font-bold text-slate-900 dark:text-white">
                <td className="py-3 px-3">
                  TOTAL {selectedYear}
                </td>
                <td className="py-3 px-3 text-right text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                  +{fmt(summary?.totalYearCredit || 0)}
                </td>
                <td className="py-3 px-3 text-right text-rose-600 dark:text-rose-400 font-mono tabular-nums">
                  -{fmt(summary?.totalYearDebit || 0)}
                </td>
                <td className={`py-3 px-3 text-right font-mono tabular-nums text-sm font-black ${
                  (summary?.netYearSavings || 0) >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}>
                  {(summary?.netYearSavings || 0) >= 0 ? `+${fmt(summary?.netYearSavings || 0)}` : `-${fmt(Math.abs(summary?.netYearSavings || 0))}`}
                </td>
                <td colSpan={2} className="py-3 px-3 text-center text-[11px] text-slate-500 dark:text-slate-400">
                  Annual Net Balance
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ADD / EDIT SAVING ENTRY MODAL
         ───────────────────────────────────────────────────────────── */}
      {showAddModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 m-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <PiggyBank className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingId ? 'Edit Savings Record' : 'Record New Savings / Withdrawal'}
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Type Selection: Credit vs Debit */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                  Transaction Type *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'credit' })}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      formData.type === 'credit'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4 text-emerald-500" />
                    <span>Credit (Deposit / Saved)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, type: 'debit' })}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      formData.type === 'debit'
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 ring-2 ring-rose-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-rose-500" />
                    <span>Debit (Withdraw / Spent)</span>
                  </button>
                </div>
              </div>

              {/* Title / Reason */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                  Title / Reason for Savings *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. November Room Buffer or Laptop Fund"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Amount & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    Amount ({currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="e.g. 2500"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    Category Goal *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {categoriesList.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Date & Scope */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                    Scope *
                  </label>
                  <select
                    value={formData.scope}
                    onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="personal">Personal Reserve</option>
                    {room && <option value="room">Shared Room Reserve</option>}
                  </select>
                </div>
              </div>

              {/* Optional Notes */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1.5">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kept in cash / bank savings account"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Record' : 'Save Entry'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
