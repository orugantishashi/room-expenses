import React, { useState, useEffect, useRef } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { X, Check, AlertCircle, Calendar, Tag, User, DollarSign, RefreshCw, Upload, FileText, Image as ImageIcon, Trash2 } from 'lucide-react';

const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const AddExpenseModal = () => {
  const {
    isAddModalOpen,
    closeAddModal,
    editingExpense,
    saveExpense,
    categories,
    currencySymbol,
    dashboardData
  } = useExpenses();
  const { room, user } = useAuth();

  const roomMembers = room?.members || [];
  const latestDefaultsRef = useRef({ categories, roomMembers, user });
  latestDefaultsRef.current = { categories, roomMembers, user };
  const wasOpenRef = useRef(false);
  const lastEditingIdRef = useRef(null);

  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [paidBy, setPaidBy] = useState('');

  const [date, setDate] = useState(getTodayString());
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [frequency, setFrequency] = useState('monthly');

  // Dummy bill/receipt uploader state (UI preview only until backend storage is added)
  const [billFile, setBillFile] = useState(null);
  const [billPreviewUrl, setBillPreviewUrl] = useState('');
  const [isDraggingBill, setIsDraggingBill] = useState(false);
  const billInputRef = useRef(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Close modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeAddModal();
    };
    if (isAddModalOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddModalOpen, closeAddModal]);

  // Initialize/reset form ONLY when modal opens or the target expense being edited changes.
  // Never reset typed fields when background sync updates categories, roomMembers, or user!
  useEffect(() => {
    const currentEditingId = editingExpense?._id || (editingExpense ? '__preset__' : null);
    const justOpened = isAddModalOpen && !wasOpenRef.current;
    const editingTargetChanged = isAddModalOpen && currentEditingId !== lastEditingIdRef.current;

    wasOpenRef.current = isAddModalOpen;
    if (!isAddModalOpen) {
      lastEditingIdRef.current = null;
      return;
    }

    if (!justOpened && !editingTargetChanged) {
      return;
    }
    lastEditingIdRef.current = currentEditingId;

    const { categories: cats, roomMembers: members, user: curUser } = latestDefaultsRef.current;

    if (editingExpense) {
      setAmount(editingExpense.amount || '');
      setDescription(editingExpense.description || '');
      setCategory(editingExpense.category || (cats[0]?.name || 'Groceries'));
      
      const editPaidById = typeof editingExpense.paidBy === 'object' ? editingExpense.paidBy?._id : editingExpense.paidBy;
      setPaidBy(editPaidById || curUser?._id || '');

      setDate(editingExpense.date ? new Date(editingExpense.date).toISOString().split('T')[0] : getTodayString());
      setNotes(editingExpense.notes || '');
      setRecurring(Boolean(editingExpense.recurring));
      setFrequency(editingExpense.frequency || 'monthly');
    } else {
      setAmount('');
      setDescription('');
      setCategory(cats[0]?.name || 'Groceries');
      
      const firstMemberId = members.length > 0
        ? (typeof members[0] === 'object' ? members[0]._id : members[0])
        : '';
      setPaidBy(curUser?._id || firstMemberId || '');

      setDate(getTodayString());
      setNotes('');
      setRecurring(false);
      setFrequency('monthly');
    }
    setBillFile(null);
    setBillPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
    if (billInputRef.current) {
      billInputRef.current.value = '';
    }
    setError('');
  }, [editingExpense, isAddModalOpen]);

  // If category or paidBy were initially empty while async data loaded, fill them without touching other fields
  useEffect(() => {
    if (!isAddModalOpen) return;
    if (!category && categories.length > 0) {
      setCategory(categories[0].name);
    }
    if (!paidBy) {
      const firstMemberId = roomMembers.length > 0
        ? (typeof roomMembers[0] === 'object' ? roomMembers[0]._id : roomMembers[0])
        : '';
      const fallbackPaidBy = user?._id || firstMemberId || '';
      if (fallbackPaidBy) setPaidBy(fallbackPaidBy);
    }
  }, [isAddModalOpen, categories, roomMembers, user, category, paidBy]);

  // Revoke object URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (billPreviewUrl) URL.revokeObjectURL(billPreviewUrl);
    };
  }, [billPreviewUrl]);

  const handleBillFileSelect = (file) => {
    if (!file) return;
    if (billPreviewUrl) {
      URL.revokeObjectURL(billPreviewUrl);
    }
    setBillFile(file);
    if (file.type && file.type.startsWith('image/')) {
      setBillPreviewUrl(URL.createObjectURL(file));
    } else {
      setBillPreviewUrl('');
    }
  };

  const handleRemoveBillFile = () => {
    if (billPreviewUrl) {
      URL.revokeObjectURL(billPreviewUrl);
    }
    setBillFile(null);
    setBillPreviewUrl('');
    if (billInputRef.current) {
      billInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (!isAddModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid amount greater than 0');
      return;
    }

    if (!description || !description.trim()) {
      setError('Please enter an expense description');
      return;
    }

    if (!category) {
      setError('Please select a category');
      return;
    }

    const finalPaidBy = paidBy && paidBy !== 'undefined' ? paidBy : (user?._id || '');
    if (!finalPaidBy) {
      setError('Please select who paid for this expense');
      return;
    }

    setSubmitting(true);
    const res = await saveExpense({
      amount: numAmount,
      description: description.trim(),
      category: category.trim(),
      paidBy: finalPaidBy,
      expenseType: 'shared',
      date: date || getTodayString(),
      notes: notes.trim(),
      recurring,
      frequency
    });

    setSubmitting(false);
    if (!res.success) {
      setError(res.message);
    }
  };

  const monthlyBudget = Number(dashboardData?.budget?.monthlyBudget) || 0;
  const currentSpent = Number(dashboardData?.budget?.spent) || 0;
  const numAmount = parseFloat(amount) || 0;

  // Warning conditions:
  const noBudgetSet = monthlyBudget <= 0;
  const willExceedBudget = monthlyBudget > 0 && (currentSpent + numAmount > monthlyBudget);
  const projectedDeficit = monthlyBudget > 0
    ? (currentSpent + numAmount - monthlyBudget)
    : (currentSpent + numAmount);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAddModal();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 animate-fade-in overflow-y-auto"
    >
      <div className="relative w-full sm:max-w-lg bg-white dark:bg-slate-900 sm:rounded-2xl rounded-t-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden sm:my-8">
        
        {/* Drag handle (mobile only) */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600"></div>
        </div>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-4 h-4" />
            </span>
            <span>{editingExpense ? 'Edit Expense' : 'Add New Expense'}</span>
          </h2>
          <button
            onClick={closeAddModal}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors touch-manipulation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 max-h-[80vh] overflow-y-auto">
          
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Warning 1: No Budget Set */}
          {noBudgetSet && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">⚠️ Warning: No room budget set for this month</p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Adding expenses without a budget will result in a negative balance ({numAmount > 0 ? `-${currencySymbol}${projectedDeficit.toLocaleString('en-IN')}` : `-${currencySymbol}${currentSpent.toLocaleString('en-IN')}`}). You can configure a room budget anytime in Settings.
                </p>
              </div>
            </div>
          )}

          {/* Warning 2: Exceeding Budget */}
          {!noBudgetSet && willExceedBudget && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold">⚠️ Warning: Expense exceeds room budget!</p>
                <p className="text-[11px] text-rose-700 dark:text-rose-400">
                  Monthly limit: {currencySymbol}{monthlyBudget.toLocaleString('en-IN')}. Adding this expense will cause a negative remaining balance of <strong className="font-bold text-rose-600 dark:text-rose-400">-{currencySymbol}{projectedDeficit.toLocaleString('en-IN')}</strong>.
                </p>
              </div>
            </div>
          )}

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Amount ({currencySymbol}) *
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 font-bold text-base">
                {currencySymbol}
              </span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Expense Description *
            </label>
            <input
              type="text"
              placeholder="e.g. Monthly Grocery, Wi-Fi bill"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>

          {/* Category & Paid By in 2 columns */}
          <div className="grid grid-cols-2 gap-3">
            
            {/* Category */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Category *
              </label>
              <div className="relative">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-medium focus:ring-2 focus:ring-emerald-500 outline-none appearance-none cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat._id || cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Paid By Member */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Paid By *
              </label>
              <select
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
                className="w-full px-3 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-medium focus:ring-2 focus:ring-emerald-500 outline-none appearance-none cursor-pointer"
              >
                {roomMembers.map((m) => {
                  const memberId = typeof m === 'object' && m?._id ? m._id : m;
                  const memberName = typeof m === 'object' && m?.name ? m.name : (m === user?._id ? user?.name : 'Member');
                  return (
                    <option key={memberId} value={memberId}>
                      {memberName}
                    </option>
                  );
                })}
              </select>
            </div>

          </div>

          {/* Date */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Date *
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          {/* Recurring Option */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-emerald-500" />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Recurring Expense?
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all dark:peer-focus:ring-emerald-800 peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          {/* Notes Optional */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Notes (Optional)
            </label>
            <textarea
              rows="2"
              placeholder="Additional details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
            ></textarea>
          </div>

          {/* Bill / Receipt Uploader (Dummy UI Preview) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Bill / Receipt Upload (Optional)
              </label>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                Preview Mode
              </span>
            </div>

            <input
              ref={billInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => handleBillFileSelect(e.target.files?.[0])}
              className="hidden"
            />

            {!billFile ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => billInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    billInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingBill(true);
                }}
                onDragLeave={() => setIsDraggingBill(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingBill(false);
                  handleBillFileSelect(e.dataTransfer.files?.[0]);
                }}
                className={`flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed transition-all cursor-pointer text-center ${
                  isDraggingBill
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-emerald-400 dark:hover:border-emerald-600'
                }`}
              >
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <Upload className="w-4 h-4" />
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Click to attach bill or drag &amp; drop
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Supports JPG, PNG, or PDF receipt (local preview only for now)
                </p>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 min-w-0">
                  {billPreviewUrl ? (
                    <img
                      src={billPreviewUrl}
                      alt="Bill preview"
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      {billFile.type?.startsWith('image/') ? (
                        <ImageIcon className="w-5 h-5" />
                      ) : (
                        <FileText className="w-5 h-5" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {billFile.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatFileSize(billFile.size)} • Ready (not uploaded yet)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveBillFile}
                  title="Remove attached bill"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Submit & Cancel Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={closeAddModal}
              className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors touch-manipulation"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer touch-manipulation"
            >
              {submitting ? 'Saving...' : editingExpense ? 'Update Expense' : 'Save Expense'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
