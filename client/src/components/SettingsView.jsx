import React, { useState } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { budgetAPI, categoryAPI, expenseAPI } from '../services/api';
import {
  Settings,
  Users,
  DollarSign,
  Tag,
  Download,
  Upload,
  Trash2,
  Plus,
  Check,
  AlertTriangle,
  RefreshCw,
  Copy
} from 'lucide-react';

export const SettingsView = () => {
  const {
    categories,
    currencySymbol,
    setCurrencySymbol,
    selectedMonth,
    selectedYear,
    dashboardData,
    refreshData
  } = useExpenses();

  const { room, user } = useAuth();
  const roomMembers = room?.members || [];

  const [budgetInput, setBudgetInput] = useState(dashboardData?.budget?.monthlyBudget || 25000);
  const [newCatName, setNewCatName] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);
  const [addingCat, setAddingCat] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSaveBudget = async () => {
    if (!budgetInput || budgetInput <= 0) return;
    setSavingBudget(true);
    try {
      await budgetAPI.setBudget({
        amount: parseFloat(budgetInput),
        month: selectedMonth,
        year: selectedYear
      });
      refreshData();
      setMsg('Monthly budget updated!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      await categoryAPI.addCategory({ name: newCatName.trim() });
      setNewCatName('');
      refreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await categoryAPI.deleteCategory(id);
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyCode = () => {
    if (room?.roomCode) {
      navigator.clipboard.writeText(room.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (Array.isArray(data)) {
          for (const item of data) {
            await expenseAPI.createExpense({
              amount: item.amount,
              description: item.description,
              category: item.category,
              paidBy: item.paidBy?._id || user._id,
              expenseType: item.expenseType || 'shared',
              date: item.date,
              notes: item.notes || ''
            });
          }
          refreshData();
          setMsg('Import successful!');
          setTimeout(() => setMsg(''), 3000);
        }
      } catch (err) {
        alert('Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleClearAllData = async () => {
    setClearing(true);
    try {
      const expensesRes = await expenseAPI.getExpenses({ month: selectedMonth, year: selectedYear });
      if (expensesRes.data.success) {
        for (const exp of expensesRes.data.data) {
          await expenseAPI.deleteExpense(exp._id);
        }
      }
      refreshData();
      setShowClearModal(false);
      setMsg('All month expenses cleared!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-500" />
          <span>Room Settings & Preferences</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Manage room members, custom categories, default budget limits, currency, and data export/import.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-2 border border-emerald-300">
          <Check className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      {/* 1. Room Members Info & Code Sharing */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-500" />
            <span>Room Members ({roomMembers.length}/3)</span>
          </h3>
          <button
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 transition-colors"
          >
            <span>Code: <strong>{room?.roomCode}</strong></span>
            {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {roomMembers.map((m, idx) => (
            <div key={m._id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-emerald-500 text-white font-bold text-xs flex items-center justify-center">
                  {idx + 1}
                </div>
                <span className="font-bold text-sm text-slate-900 dark:text-white">{m.name}</span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{m.email}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Monthly Budget Setting & Currency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Monthly Budget Card */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <span>Monthly Budget ({currencySymbol})</span>
          </h3>

          <div className="flex items-center gap-3">
            <input
              type="number"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <button
              onClick={handleSaveBudget}
              disabled={savingBudget}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow transition-all cursor-pointer shrink-0"
            >
              {savingBudget ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </div>

        {/* Currency Symbol Selector */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-indigo-500" />
            <span>Currency Symbol</span>
          </h3>

          <div className="grid grid-cols-4 gap-2">
            {['₹', '$', '€', '£'].map((sym) => (
              <button
                key={sym}
                onClick={() => setCurrencySymbol(sym)}
                className={`py-2.5 rounded-xl font-bold text-base transition-all cursor-pointer ${
                  currencySymbol === sym
                    ? 'bg-emerald-500 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* 3. Custom Categories Manager */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Tag className="w-5 h-5 text-teal-500" />
          <span>Category Manager</span>
        </h3>

        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            placeholder="Add new custom category..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="w-full px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none"
          />
          <button
            type="submit"
            disabled={addingCat}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold text-xs shadow transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((c) => (
            <div
              key={c._id || c.name}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700"
            >
              <span>{c.name}</span>
              {c._id && (
                <button
                  onClick={() => handleDeleteCategory(c._id)}
                  className="text-slate-400 hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 4. Data Management (Backup, Restore, Clear Data) */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Data Backup & Management
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-indigo-500" />
            <span>Restore / Import JSON</span>
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>

          <button
            onClick={() => setShowClearModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Month Data</span>
          </button>
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Clear All Expenses for This Month?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This will permanently delete all expenses for {selectedMonth}/{selectedYear}.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleClearAllData}
                disabled={clearing}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow"
              >
                {clearing ? 'Clearing...' : 'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
