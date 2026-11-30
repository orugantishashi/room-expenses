import React from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { LoadingScreen } from './LoadingScreen';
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
    return <LoadingScreen message="Loading room financial dashboard..." emoji="💰" />;
  }

  const { metrics, whoPaid, budget, personalBudget, settlement, categoryTotals } = dashboardData;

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
    <div className="space-y-5 animate-fade-in pb-20 md:pb-8">
      
      {/* ─────────────────────────────────────────────────────────────
          1. EXECUTIVE LEDGER COMMAND: Room Budget & Personal Standing
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Card 1 (Spans 2 cols): Room Balance & Budget Tracker */}
        <div className="lg:col-span-2 unslop-card rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Room Total • {monthNames[selectedMonth - 1]} {selectedYear}
                </span>
                <span className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded text-[11px] tabular-nums ${
                  isLess
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                }`}>
                  {isLess ? <TrendingDown className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <TrendingUp className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                  <span>{fmt(absDiff)} {isLess ? 'less' : 'more'} vs last month</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => openAddModal()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer active:scale-98"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>
              </div>
            </div>

            {/* Big Tabular Spend Figure */}
            <div className="pt-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
                {fmt(metrics.totalCurrentMonth)}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Total aggregate expenditures logged across all flatmates this month.
              </p>
            </div>
          </div>

          {/* Integrated Budget Bar */}
          <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Monthly Budget Limit:
                </span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {budget.monthlyBudget > 0 ? fmt(budget.monthlyBudget) : 'Not set'}
                </span>
                <button
                  onClick={() => setActiveTab('settings')}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer ml-1"
                >
                  Edit
                </button>

                {/* Email Alert Status Pill */}
                {budget.monthlyBudget > 0 && (
                  budget.notified100 ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                      🚨 100% Exceeded Alert Sent
                    </span>
                  ) : budget.notified80 ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      ⚠️ 80% Warning Alert Sent
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                      📧 Alerts Active
                    </span>
                  )
                )}
              </div>

              <div className="tabular-nums font-semibold text-xs">
                {budget.monthlyBudget === 0 ? (
                  metrics.totalCurrentMonth > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400">⚠️ No monthly limit set</span>
                  ) : (
                    <span className="text-slate-400">No budget configured</span>
                  )
                ) : budget.remaining < 0 ? (
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    Deficit: {fmt(Math.abs(budget.remaining))} ({budget.usagePercent}%)
                  </span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    Remaining: {fmt(budget.remaining)} ({100 - budget.usagePercent}% left)
                  </span>
                )}
              </div>
            </div>

            {/* Crisp Single Progress Track */}
            {budget.monthlyBudget > 0 && (
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${
                    budget.isExceeded
                      ? 'bg-rose-500'
                      : budget.usagePercent > 85
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.min(budget.usagePercent, 100)}%` }}
                ></div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2 (Spans 1 col): Personal Standing ("Where You Stand") */}
        <div className="unslop-card rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Your Position
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {activeMemberName}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">You Paid in Total:</span>
                <span className="text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {fmt(activeMemberData.totalPaid)}
                </span>
              </div>
              <div className="flex items-baseline justify-between text-xs text-slate-400">
                <span>Shared / Personal:</span>
                <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300">
                  {fmt(activeMemberData.sharedPaid)} / {fmt(activeMemberData.personalPaid)}
                </span>
              </div>
            </div>

            {/* Net Position Indicator */}
            <div className="pt-2">
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                activeMemberBalance?.netBalance > 0.01
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : activeMemberBalance?.netBalance < -0.01
                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                <div className="flex items-center justify-between font-bold text-sm">
                  <span>Settlement Status:</span>
                  <span className="tabular-nums font-black text-base">
                    {activeMemberBalance?.netBalance > 0.01
                      ? `+${fmt(activeMemberBalance.netBalance)}`
                      : activeMemberBalance?.netBalance < -0.01
                      ? `-${fmt(Math.abs(activeMemberBalance.netBalance))}`
                      : 'Settled Up'}
                  </span>
                </div>
                <p className="text-[11px] opacity-80 leading-tight">
                  {activeMemberBalance?.netBalance > 0.01
                    ? 'Roommates owe you money to balance the shared expenses.'
                    : activeMemberBalance?.netBalance < -0.01
                    ? 'You owe roommates money to equalize shared expenses.'
                    : 'Your balance is even. No pending dues.'}
                </p>
              </div>
            </div>

            {/* Personal Budget Progress & Alert Indicator */}
            {personalBudget?.monthlyBudget > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Personal Budget:</span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {fmt(personalBudget.spent)} / {fmt(personalBudget.monthlyBudget)} ({personalBudget.usagePercent}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 rounded-full ${
                      personalBudget.isExceeded
                        ? 'bg-rose-500'
                        : personalBudget.usagePercent > 85
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(personalBudget.usagePercent, 100)}%` }}
                  ></div>
                </div>
                {personalBudget.notified100 ? (
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-1">
                    <span>🚨</span>
                    <span>100% Personal Budget Exceeded Alert Sent</span>
                  </p>
                ) : personalBudget.notified80 ? (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                    <span>⚠️</span>
                    <span>80% Personal Budget Warning Alert Sent</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                    <span>📧</span>
                    <span>Personal Email Alerts Active</span>
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            onClick={() => setActiveTab('settlement')}
            className="w-full mt-3 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>View Complete Settlement Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. FOUR CRISP LEDGER METRIC TILES
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Total This Month */}
        <div className="unslop-card rounded-xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Month</span>
            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Receipt className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {fmt(metrics.totalCurrentMonth)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Total room ledger
          </div>
        </div>

        {/* Number of Entries */}
        <div className="unslop-card rounded-xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Logged Entries</span>
            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Zap className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {metrics.countExpenses}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Individual receipts
          </div>
        </div>

        {/* Average Daily Expense */}
        <div className="unslop-card rounded-xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Daily Average</span>
            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            {fmt(metrics.avgDailyExpense)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Run-rate per calendar day
          </div>
        </div>

        {/* Highest Expense */}
        <div className="unslop-card rounded-xl p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Highest Single</span>
            <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tabular-nums truncate">
            {fmt(metrics.highestExpense)}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 truncate" title={metrics.highestExpenseName}>
            {metrics.highestExpenseName || 'No entries yet'}
          </div>
        </div>

      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MEMBER CONTRIBUTION BREAKDOWN & SETTLEMENT FLOW MATRIX
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        
        {/* Column 1: Member Spending Contributions */}
        <div className="unslop-card rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Member Contributions
              </h3>
              <p className="text-[11px] text-slate-400">
                Proportion of room expenses paid by each flatmate
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {whoPaid.length} {whoPaid.length === 1 ? 'member' : 'members'}
            </span>
          </div>

          <div className="space-y-3.5">
            {whoPaid.map((m, idx) => {
              const totalVal = metrics.totalCurrentMonth || 1;
              const percent = Math.round((m.totalPaid / totalVal) * 100);

              return (
                <div key={m._id || idx} className="p-3 bg-slate-50/70 dark:bg-slate-800/40 rounded-xl space-y-2 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center font-bold text-[10px]">
                        {m.name ? m.name.charAt(0).toUpperCase() : idx + 1}
                      </div>
                      <span>{m.name}</span>
                      {m.name.toLowerCase() === activeMemberName.toLowerCase() && (
                        <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">(You)</span>
                      )}
                    </div>
                    <div className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {fmt(m.totalPaid)} <span className="text-[10px] text-slate-400 font-normal">({percent}%)</span>
                    </div>
                  </div>

                  {/* Clean Proportional Progress Track */}
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-900 dark:bg-emerald-500 rounded-full transition-all duration-300"
                      style={{ width: `${percent}%` }}
                    ></div>
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                    <span>Shared: {fmt(m.sharedPaid)}</span>
                    <span>Personal: {fmt(m.personalPaid)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: Simplified Settlement Action Flow */}
        <div className="unslop-card rounded-2xl p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Settlement Flow
                </h3>
                <p className="text-[11px] text-slate-400">
                  Minimum direct cash transfers needed to settle all dues
                </p>
              </div>
              <button
                onClick={() => setActiveTab('settlement')}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <span>Full Ledger</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {settlement.transfers && settlement.transfers.length > 0 ? (
              <div className="space-y-2.5">
                {settlement.transfers.map((t, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/80"
                  >
                    <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <span className="font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">
                        {t.from}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700">
                        {t.to}
                      </span>
                    </div>

                    <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
                      {fmt(t.amount)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1.5" />
                <p className="font-bold text-slate-700 dark:text-slate-300">No pending transfers</p>
                <p>All shared room expenses are completely settled up.</p>
              </div>
            )}
          </div>

          {/* Category Chart Summary (Integrated cleanly at bottom) */}
          {categoryLabels.length > 0 && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Expense Category Distribution
                </span>
                <button
                  onClick={() => setActiveTab('analytics')}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  View Details →
                </button>
              </div>
              <div className="h-40 relative">
                <Doughnut data={chartData} options={chartOptions} />
              </div>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
