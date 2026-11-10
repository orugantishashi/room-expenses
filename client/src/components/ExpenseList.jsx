import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Filter,
  ArrowUpDown,
  Edit2,
  Trash2,
  Download,
  Calendar,
  Tag,
  User,
  CheckCircle2,
  AlertTriangle,
  Receipt
} from 'lucide-react';

export const ExpenseList = () => {
  const {
    expenses,
    currencySymbol,
    categories,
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
    openAddModal,
    deleteExpense,
    selectedMonth,
    selectedYear,
    monthNames
  } = useExpenses();

  const { room, isAdmin } = useAuth();
  const roomMembers = room?.members || [];
  const canDelete = Boolean(isAdmin || room?.deletionPolicy === 'anyone');

  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  // Close delete modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmDeleteId(null);
    };
    if (confirmDeleteId) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDeleteId]);

  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  const filteredTotal = expenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
  const isFiltered = categoryFilter !== 'All' || memberFilter !== 'All' || typeFilter !== 'All' || (searchTerm && searchTerm.trim() !== '');

  const getFilterDescription = () => {
    const parts = [];
    if (categoryFilter !== 'All') parts.push(`Category: ${categoryFilter}`);
    if (memberFilter !== 'All') {
      const mem = roomMembers.find(m => m._id === memberFilter);
      parts.push(`Paid by: ${mem ? mem.name : 'Member'}`);
    }
    if (typeFilter !== 'All') parts.push(`Type: ${typeFilter === 'shared' ? 'Shared' : 'Personal'}`);
    if (searchTerm && searchTerm.trim()) parts.push(`"${searchTerm.trim()}"`);
    return parts.join(' • ');
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const handleDelete = async (id) => {
    setDeletingId(id);
    setDeleteError('');
    const res = await deleteExpense(id);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (res && !res.success) {
      setDeleteError(res.message);
      setTimeout(() => setDeleteError(''), 5000);
    }
  };

  // Export CSV helper
  const exportCSV = () => {
    if (expenses.length === 0) return;
    const headers = ['Amount', 'Description', 'Category', 'Paid By', 'Type', 'Date', 'Notes'];
    const rows = expenses.map(e => [
      e.amount,
      `"${e.description.replace(/"/g, '""')}"`,
      `"${e.category}"`,
      `"${e.paidBy?.name || 'Member'}"`,
      e.expenseType,
      new Date(e.date).toISOString().split('T')[0],
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Room_Expenses_${monthNames[selectedMonth - 1]}_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export JSON helper
  const exportJSON = () => {
    if (expenses.length === 0) return;
    const jsonStr = JSON.stringify(expenses, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Room_Expenses_Backup_${monthNames[selectedMonth - 1]}_${selectedYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Top Header & Export Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 unslop-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-emerald-500" />
            <span>Expense Ledger — {monthNames[selectedMonth - 1]} {selectedYear}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Showing <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">{expenses.length}</span> {expenses.length === 1 ? 'entry' : 'entries'}
            </span>
            <span className="text-xs text-slate-300 dark:text-slate-700">•</span>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {isFiltered ? 'Filtered Total:' : 'Total:'} {loading ? 'Calculating...' : fmt(filteredTotal)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-emerald-500" />
            <span>CSV</span>
          </button>
          <button
            onClick={exportJSON}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5 text-blue-500" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {deleteError && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Filter and Search Bar Container */}
      <div className="unslop-card rounded-2xl p-4 sm:p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search expense description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
        </div>

        {/* Filter Dropdowns Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          
          {/* Category Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c._id || c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Member Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Paid By
            </label>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="All">All Members</option>
              {roomMembers.map((m) => (
                <option key={m._id} value={m._id}>{m.name}</option>
              ))}
            </select>
          </div>

          {/* Shared vs Personal Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Type
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="All">All Types</option>
              <option value="shared">Shared Only</option>
              <option value="personal">Personal Only</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold outline-none cursor-pointer"
            >
              <option value="dateDesc">Newest First</option>
              <option value="dateAsc">Oldest First</option>
              <option value="amountDesc">Amount: High to Low</option>
              <option value="amountAsc">Amount: Low to High</option>
            </select>
          </div>

        </div>

        {/* Active Filter Total Display at Top */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isFiltered ? 'Selected Filter Total:' : 'Total of Listed Expenses:'}
            </span>
            <span className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400">
              {loading ? 'Calculating...' : fmt(filteredTotal)}
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({expenses.length} {expenses.length === 1 ? 'entry' : 'entries'})
            </span>
            {isFiltered && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <Tag className="w-3 h-3" />
                <span>{getFilterDescription()}</span>
              </span>
            )}
          </div>

          {isFiltered && (
            <button
              onClick={() => {
                setCategoryFilter('All');
                setMemberFilter('All');
                setTypeFilter('All');
                setSearchTerm('');
              }}
              className="text-xs font-semibold text-slate-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>

      </div>

      {/* Expense Entries List */}
      {loading ? (
        <div className="py-12 text-center text-slate-500">
          <div className="animate-spin rounded-full h-8 w-8 border-3 border-emerald-500 border-t-transparent mx-auto mb-2"></div>
          <span>Loading expenses...</span>
        </div>
      ) : expenses.length === 0 ? (
        <div className="unslop-card rounded-2xl p-12 text-center space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Receipt className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            No expenses found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Try adjusting your search filters or click "+ Add Expense" to log a new payment for this room.
          </p>
          <button
            onClick={() => openAddModal()}
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs shadow transition-colors cursor-pointer"
          >
            + Add Expense
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {expenses.map((exp) => (
            <div
              key={exp._id}
              className="unslop-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
                    {fmt(exp.amount)}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600 select-none">/</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {exp.description}
                  </span>
                  {exp.expenseType === 'personal' && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                      Personal
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {exp.category}
                  </span>
                  <span className="text-slate-400 dark:text-slate-600">•</span>
                  <span>Paid by <strong className="text-slate-900 dark:text-slate-100 font-bold">{exp.paidBy?.name || 'Member'}</strong></span>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <span className="font-mono tabular-nums font-medium">{formatDate(exp.date)}</span>
                  {exp.notes && (
                    <>
                      <span className="text-slate-400 dark:text-slate-600">•</span>
                      <span className="italic truncate max-w-xs text-slate-600 dark:text-slate-300">{exp.notes}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons: Edit & Delete (Delete restricted by Room Admin policy) */}
              <div className="flex items-center gap-1.5 self-end sm:self-center">
                <button
                  onClick={() => openAddModal(exp)}
                  className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Edit Expense"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                {canDelete && (
                  <button
                    onClick={() => setConfirmDeleteId(exp._id)}
                    className="p-2 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    title={isAdmin ? "Delete Expense (Admin)" : "Delete Expense"}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

            </div>
          ))}

          {/* Bottom Total of Filtered Selection */}
          <div className="unslop-card rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 mt-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-slate-900 dark:bg-slate-800 text-white flex items-center justify-center font-bold">
                <Receipt className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{isFiltered ? 'Filtered Subtotal' : 'Total Month Spend'}</span>
                  {isFiltered && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      Active Filter
                    </span>
                  )}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isFiltered
                    ? `${getFilterDescription()} — ${expenses.length} matching ${expenses.length === 1 ? 'entry' : 'entries'}`
                    : `All ${expenses.length} entries for ${monthNames[selectedMonth - 1]} ${selectedYear}`}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Total Amount
              </span>
              <span className="text-xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {loading ? 'Calculating...' : fmt(filteredTotal)}
              </span>
            </div>
          </div>

        </div>
      )}

      {/* Delete Confirmation Modal - Rendered via Portal at body level to guarantee true screen centering */}
      {confirmDeleteId && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteId(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 m-auto">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Confirm Delete Expense
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Are you sure you want to delete this expense? This action cannot be undone and will update room calculations.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                disabled={deletingId === confirmDeleteId}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow hover:shadow-md transition-all cursor-pointer"
              >
                {deletingId === confirmDeleteId ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
