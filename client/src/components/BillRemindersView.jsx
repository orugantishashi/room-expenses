import React, { useState } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { reminderAPI } from '../services/api';
import { Bell, Plus, CheckCircle2, Clock, AlertCircle, Trash2 } from 'lucide-react';

export const BillRemindersView = () => {
  const { reminders, currencySymbol, refreshData, openAddModal } = useExpenses();

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('5');
  const [category, setCategory] = useState('Rent');
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;
  const todayDate = new Date().getDate();

  const handleTogglePaid = async (rem) => {
    try {
      await reminderAPI.togglePaid(rem._id);
      refreshData();
      if (!rem.isPaid) {
        // Automatically prompt adding as expense
        openAddModal({
          description: rem.title,
          amount: rem.amount,
          category: rem.category || 'Rent'
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await reminderAPI.deleteReminder(id);
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim() || !amount || !dueDate) return;

    setSubmitting(true);
    try {
      await reminderAPI.createReminder({
        title: title.trim(),
        amount: parseFloat(amount),
        dueDate: parseInt(dueDate),
        category
      });
      setTitle('');
      setAmount('');
      setShowAddForm(false);
      refreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header */}
      <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-6 h-6 text-amber-500" />
            <span>Recurring Bill Reminders</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track monthly bill due dates (Rent, Wi-Fi, Electricity) and convert to paid expenses with one click.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow hover:shadow-md transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{showAddForm ? 'Cancel' : '+ New Reminder'}</span>
        </button>
      </div>

      {/* Add Reminder Form Drawer */}
      {showAddForm && (
        <form onSubmit={handleCreate} className="glass-card rounded-2xl p-5 space-y-4 border border-amber-200 dark:border-amber-900">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Create Bill Reminder
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Bill Name</label>
              <input
                type="text"
                placeholder="e.g. Wi-Fi Fiber"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Amount ({currencySymbol})</label>
              <input
                type="number"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Due Date (Day of Month)</label>
              <input
                type="number"
                min="1"
                max="31"
                placeholder="5"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
              >
                <option value="Rent">Rent</option>
                <option value="Internet/Wi-Fi">Internet/Wi-Fi</option>
                <option value="Electricity">Electricity</option>
                <option value="Water">Water</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow transition-all cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Reminder'}
            </button>
          </div>
        </form>
      )}

      {/* Reminders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {reminders && reminders.map((rem) => {
          const isOverdue = !rem.isPaid && todayDate > rem.dueDate;
          const isDueSoon = !rem.isPaid && (rem.dueDate - todayDate >= 0 && rem.dueDate - todayDate <= 3);

          return (
            <div
              key={rem._id}
              className={`glass-card rounded-2xl p-5 space-y-3 transition-all ${
                rem.isPaid
                  ? 'border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/20 dark:bg-emerald-950/20 opacity-80'
                  : isOverdue
                  ? 'border-rose-300 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/30'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-xl text-white ${
                    rem.isPaid ? 'bg-emerald-500' : isOverdue ? 'bg-rose-500' : 'bg-amber-500'
                  }`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {rem.title}
                    </h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Due on {rem.dueDate}th of every month
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleDelete(rem._id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors"
                  title="Delete reminder"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-base font-extrabold text-slate-900 dark:text-white">
                  {fmt(rem.amount)}
                </span>

                <button
                  onClick={() => handleTogglePaid(rem)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                    rem.isPaid
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : isOverdue
                      ? 'bg-rose-500 text-white shadow'
                      : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-emerald-600'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{rem.isPaid ? 'Paid' : 'Mark Paid & Add Expense'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
