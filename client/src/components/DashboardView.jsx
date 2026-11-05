import React from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import {
  TrendingDown,
  TrendingUp,
  Receipt,
  Calendar,
  Zap,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  PieChart as PieIcon,
  Plus,
  UserCheck,
  Sparkles,
  Crown
} from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export const DashboardView = () => {
  const { user } = useAuth();
  const {
    dashboardData,
    currencySymbol,
    selectedMonth,
    selectedYear,
    monthNames,
    openAddModal,
    setActiveTab
  } = useExpenses();

  if (!dashboardData) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-500 border-t-transparent"></div>
      </div>
    );
  }

  const { metrics, whoPaid, budget, settlement, categoryTotals } = dashboardData;

  // Formatting helper with proper negative value support (-₹500 instead of ₹-500)
  const fmt = (val) => {
    const num = Number(val || 0);
    if (num < 0) {
      return `-${currencySymbol}${Math.abs(num).toLocaleString('en-IN')}`;
    }
    return `${currencySymbol}${num.toLocaleString('en-IN')}`;
  };

  // Month comparison text
  const isLess = metrics.monthDifference <= 0;
  const absDiff = Math.abs(metrics.monthDifference);

  // Category chart config
  const categoryLabels = Object.keys(categoryTotals || {});
  const categoryValues = Object.values(categoryTotals || {});

  const chartData = {
    labels: categoryLabels,
    datasets: [
      {
        data: categoryValues,
        backgroundColor: [
          '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899',
          '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#64748b'
        ],
        borderWidth: 2,
        borderColor: '#ffffff'
      }
    ]
  };

  const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 768;
  const chartOptions = {
    plugins: {
      legend: {
        position: isSmallScreen ? 'bottom' : 'right',
        labels: {
          boxWidth: 10,
          padding: isSmallScreen ? 8 : 12,
          font: { size: isSmallScreen ? 10 : 11, family: 'Plus Jakarta Sans' }
        }
      }
    },
    maintainAspectRatio: false
  };

  const activeMemberName = user?.name || whoPaid[0]?.name || 'You';
  const activeMemberData = whoPaid.find(m => m.name.toLowerCase() === activeMemberName.toLowerCase()) || whoPaid[0] || { totalPaid: 0, sharedPaid: 0, personalPaid: 0 };
  const activeMemberBalance = settlement?.memberBalances?.find(mb => mb.name.toLowerCase() === activeMemberName.toLowerCase());

  // Personal transfers concerning active member
  const activeTransfersFrom = settlement?.transfers?.filter(t => t.from.toLowerCase() === activeMemberName.toLowerCase()) || [];
  const activeTransfersTo = settlement?.transfers?.filter(t => t.to.toLowerCase() === activeMemberName.toLowerCase()) || [];

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in pb-28 md:pb-8">
      
      {/* 1. TOP PROMINENT CARD: Strict Room Monthly Budget & Expenditure Summary */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 p-4 sm:p-8 text-white shadow-2xl border border-emerald-500/20">
        <div className="hidden sm:block absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-800/80 pb-3 sm:pb-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-extrabold tracking-widest uppercase">
                <Calendar className="w-4 h-4" />
                <span>Strict Room Budget Tracker — {monthNames[selectedMonth - 1]} {selectedYear}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black mt-1 text-white">
                Monthly Expenditure Overview
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => openAddModal()}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Expense</span>
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 transition-colors"
              >
                Edit Budget
              </button>
            </div>
          </div>

          {/* 3 Key Budget Metrics: Budget vs Debited Spent vs Remaining */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Monthly Budget */}
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Room Monthly Budget
              </span>
              <div className="text-2xl sm:text-3xl font-black text-white">
                {fmt(budget.monthlyBudget)}
              </div>
              <span className="text-[11px] text-slate-400 block">
                {budget.monthlyBudget === 0 ? 'Click Edit Budget to set limit' : 'Strict spending limit'}
              </span>
            </div>

            {/* Total Debited / Spent */}
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Total Spent (Debited)
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-400">
                {fmt(metrics.totalCurrentMonth)}
              </div>
              <span className="text-[11px] text-slate-400 block">Total relative expenditures logged</span>
            </div>

            {/* Remaining Budget */}
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Remaining Budget
              </span>
              <div className={`text-2xl sm:text-3xl font-black ${
                budget.remaining < 0 || (budget.monthlyBudget === 0 && metrics.totalCurrentMonth > 0)
                  ? 'text-rose-400'
                  : 'text-emerald-400'
              }`}>
                {fmt(budget.remaining)}
              </div>
              <div className="text-[11px] text-slate-400">
                {budget.monthlyBudget === 0 ? (
                  metrics.totalCurrentMonth > 0 ? (
                    <span className="text-rose-400 font-bold flex items-center gap-1">
                      ⚠️ Negative Balance (No budget set)
                    </span>
                  ) : (
                    'No budget set yet'
                  )
                ) : budget.remaining < 0 ? (
                  <span className="text-rose-400 font-bold flex items-center gap-1">
                    ⚠️ Over Budget / Deficit
                  </span>
                ) : (
                  'Safe budget balance'
                )}
              </div>
            </div>

          </div>

          {/* Month-End Budget Expenditure Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-300">
              <span>Month-End Expenditure Usage ({budget.usagePercent}%)</span>
              <span>{fmt(metrics.totalCurrentMonth)} of {fmt(budget.monthlyBudget)}</span>
            </div>
            <div className="w-full bg-slate-800 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-700">
              <div
                className={`h-full transition-all duration-500 rounded-full ${
                  budget.isExceeded
                    ? 'bg-rose-500'
                    : budget.usagePercent > 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${budget.usagePercent}%` }}
              ></div>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Personalized Active Member Header Banner */}
      <div className="glass-card rounded-2xl p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 border border-slate-800 text-white relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-400 to-cyan-500 flex items-center justify-center font-black text-2xl text-slate-950 shadow-lg shadow-emerald-500/20">
              {activeMemberName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black text-white">
                  {activeMemberName}'s Personal Profile
                </h2>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Active Member
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Personal expense summary & settlement balance for {monthNames[selectedMonth - 1]} {selectedYear}
              </p>
            </div>
          </div>

          {/* Quick Active Member Stats */}
          <div className="flex items-center gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <div className="px-3 border-r border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">You Paid</span>
              <span className="text-lg font-black text-emerald-400">{fmt(activeMemberData.totalPaid)}</span>
            </div>
            <div className="px-3 border-r border-slate-800 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Shared</span>
              <span className="text-sm font-bold text-slate-200">{fmt(activeMemberData.sharedPaid)}</span>
            </div>
            <div className="px-3 text-center">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Status</span>
              <span className={`text-xs font-black ${
                activeMemberBalance?.netBalance > 0.01
                  ? 'text-emerald-400'
                  : activeMemberBalance?.netBalance < -0.01
                  ? 'text-rose-400'
                  : 'text-slate-300'
              }`}>
                {activeMemberBalance?.netBalance > 0.01
                  ? `+${fmt(activeMemberBalance.netBalance)}`
                  : activeMemberBalance?.netBalance < -0.01
                  ? `-${fmt(Math.abs(activeMemberBalance.netBalance))}`
                  : 'Settled'}
              </span>
            </div>
          </div>
        </div>
      </div>


      {/* Personal Settlement Alert Notice if member owes or receives */}
      {(activeTransfersFrom.length > 0 || activeTransfersTo.length > 0) && (
        <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-800/60 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <span className="font-bold text-slate-200">
              Personal Settlement Status for {activeMemberName}:
            </span>
            {activeTransfersFrom.map((t, idx) => (
              <span key={idx} className="px-2.5 py-1 rounded-lg bg-rose-950 text-rose-300 font-bold border border-rose-800">
                You owe {t.to} {fmt(t.amount)}
              </span>
            ))}
            {activeTransfersTo.map((t, idx) => (
              <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-950 text-emerald-300 font-bold border border-emerald-800">
                {t.from} owes you {fmt(t.amount)}
              </span>
            ))}
          </div>
          <button
            onClick={() => setActiveTab('settlement')}
            className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
          >
            View Settlement →
          </button>
        </div>
      )}

      {/* Main Current Month Total Banner Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-slate-900 p-4 sm:p-8 text-white shadow-xl shadow-emerald-500/10">
        <div className="hidden sm:block absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div>
            <div className="flex items-center gap-2 text-emerald-100 text-xs sm:text-sm font-medium tracking-wide uppercase">
              <Calendar className="w-4 h-4" />
              <span>Room Total Expense — {monthNames[selectedMonth - 1]} {selectedYear}</span>
            </div>
            <div className="text-3xl sm:text-5xl font-black mt-1.5 sm:mt-2 tracking-tight">
              {fmt(metrics.totalCurrentMonth)}
            </div>

            {/* Difference vs Previous Month */}
            <div className="mt-2.5 sm:mt-3 flex items-center gap-2 text-xs sm:text-sm">
              <span className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[11px] sm:text-xs ${
                isLess ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30' : 'bg-amber-400/20 text-amber-200 border border-amber-300/30'
              }`}>
                {isLess ? <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-300" /> : <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300" />}
                <span>{fmt(absDiff)} {isLess ? 'less' : 'more'} vs last month</span>
              </span>
            </div>
          </div>

          <button
            onClick={() => openAddModal()}
            className="self-start md:self-auto flex items-center gap-2 px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl bg-white text-emerald-700 font-bold text-xs sm:text-sm shadow-lg shadow-black/10 hover:bg-emerald-50 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Add New Expense</span>
          </button>
        </div>
      </div>

      {/* 2. 4 Summary Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        
        {/* Total This Month */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Total Month</span>
            <div className="p-1.5 sm:p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <Receipt className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {fmt(metrics.totalCurrentMonth)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Overall expenses
          </div>
        </div>

        {/* Number of Expenses */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">No. of Entries</span>
            <div className="p-1.5 sm:p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
              <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {metrics.countExpenses}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Logged entries
          </div>
        </div>

        {/* Average Daily Expense */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Daily Avg</span>
            <div className="p-1.5 sm:p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {fmt(metrics.avgDailyExpense)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Average per day
          </div>
        </div>

        {/* Highest Expense */}
        <div className="rounded-2xl p-3.5 sm:p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all hover:shadow-md">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-400 mb-1.5 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">Highest</span>
            <div className="p-1.5 sm:p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            {fmt(metrics.highestExpense)}
          </div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate" title={metrics.highestExpenseName}>
            {metrics.highestExpenseName}
          </div>
        </div>

      </div>

      {/* 3. Monthly Budget & Warning Widget */}
      <div className="rounded-2xl p-5 sm:p-6 space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Monthly Budget Status</h3>
            {budget.isExceeded && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900">
                <AlertTriangle className="w-3.5 h-3.5" /> Exceeded!
              </span>
            )}
          </div>
          <button
            onClick={() => setActiveTab('settings')}
            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
          >
            Edit Budget
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs sm:text-sm py-2.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/60">
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px] font-semibold">Budget</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">{fmt(budget.monthlyBudget)}</span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px] font-semibold">Spent</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base">{fmt(budget.spent)}</span>
          </div>
          <div>
            <span className="text-slate-600 dark:text-slate-400 block text-[11px] font-semibold">Remaining</span>
            <span className={`font-black text-sm sm:text-base ${budget.remaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {fmt(budget.remaining)}
            </span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full bg-slate-200 dark:bg-slate-700 h-3 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              budget.isExceeded
                ? 'bg-rose-500'
                : budget.usagePercent > 80
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
            style={{ width: `${budget.usagePercent}%` }}
          ></div>
        </div>
      </div>

      {/* 4. "Who Paid" Section & Quick Settlement side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Who Paid Card */}
        <div className="rounded-2xl p-5 sm:p-6 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-500" />
              <span>Who Paid</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              Member Breakdown
            </span>
          </div>

          <div className="space-y-3">
            {whoPaid.map((m, idx) => {
              const totalVal = metrics.totalCurrentMonth || 1;
              const percent = Math.round((m.totalPaid / totalVal) * 100);
              const colors = ['from-emerald-500 to-teal-400', 'from-blue-500 to-indigo-400', 'from-purple-500 to-pink-400'];
              const colorClass = colors[idx % colors.length];

              return (
                <div key={m._id} className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-sm">
                    <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"></div>
                      <span>{m.name}</span>
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {fmt(m.totalPaid)}
                    </div>
                  </div>

                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${colorClass} transition-all duration-500 rounded-full`}
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Shared: {fmt(m.sharedPaid)}</span>
                    <span>Personal: {fmt(m.personalPaid)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Settlement Summary Card */}
        <div className="rounded-2xl p-5 sm:p-6 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-teal-500" />
              <span>Settlement Summary</span>
            </h3>
            <button
              onClick={() => setActiveTab('settlement')}
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1"
            >
              <span>Full Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Equal share per member: <strong className="text-slate-800 dark:text-slate-200">{fmt(settlement.equalSharePerMember)}</strong>
          </div>

          {settlement.transfers && settlement.transfers.length > 0 ? (
            <div className="space-y-2.5">
              {settlement.transfers.map((t, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200">
                    <span className="font-bold text-slate-900 dark:text-white">{t.from}</span>
                    <ArrowRight className="w-4 h-4 text-emerald-500" />
                    <span className="font-bold text-slate-900 dark:text-white">{t.to}</span>
                  </div>
                  <span className="font-extrabold text-sm text-emerald-700 dark:text-emerald-300">
                    {fmt(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-xs bg-slate-50 dark:bg-slate-800/40 rounded-xl">
              🎉 All members are equal! No pending settlement debts.
            </div>
          )}
        </div>

      </div>

      {/* 5. Category Analysis Quick Chart */}
      {categoryLabels.length > 0 && (
        <div className="rounded-2xl p-5 sm:p-6 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PieIcon className="w-5 h-5 text-indigo-500" />
              <span>Category Breakdown</span>
            </h3>
            <button
              onClick={() => setActiveTab('analytics')}
              className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
            >
              View Analytics
            </button>
          </div>

          <div className="h-56">
            <Doughnut data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

    </div>
  );
};
