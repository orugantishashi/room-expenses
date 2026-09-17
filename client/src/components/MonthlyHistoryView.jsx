import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { History, TrendingDown, TrendingUp, Calendar, ArrowRight, CheckCircle } from 'lucide-react';
import { expenseAPI } from '../services/api';

export const MonthlyHistoryView = () => {
  const {
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    monthNames,
    currencySymbol,
    dashboardData,
    setActiveTab
  } = useExpenses();

  const [monthlyTotals, setMonthlyTotals] = useState([]);
  const [loading, setLoading] = useState(false);

  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  useEffect(() => {
    // Generate historical months list (June, July, August, September 2026)
    const fetchHistoryTotals = async () => {
      setLoading(true);
      const historyList = [
        { month: 9, year: 2026 },
        { month: 8, year: 2026 },
        { month: 7, year: 2026 },
        { month: 6, year: 2026 }
      ];

      const results = await Promise.all(
        historyList.map(async (item) => {
          try {
            const res = await expenseAPI.getExpenses({ month: item.month, year: item.year });
            const total = res.data.success ? res.data.data.reduce((s, e) => s + e.amount, 0) : 0;
            return { ...item, total, count: res.data.data ? res.data.data.length : 0 };
          } catch (err) {
            return { ...item, total: 0, count: 0 };
          }
        })
      );

      setMonthlyTotals(results);
      setLoading(false);
    };

    fetchHistoryTotals();
  }, [selectedMonth, selectedYear]);

  const metrics = dashboardData?.metrics || {};
  const isLess = metrics.monthDifference <= 0;
  const absDiff = Math.abs(metrics.monthDifference || 0);

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Top Header */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <History className="w-6 h-6 text-emerald-500" />
          <span>Monthly Expense History & Comparison</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Compare room spending across previous months and click any month to inspect detailed breakdown.
        </p>
      </div>

      {/* "This Month vs Previous Month" Comparison Box */}
      <div className="glass-card rounded-2xl p-6 bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 dark:from-slate-900 dark:via-slate-850 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800 space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-emerald-500" />
          <span>This Month vs Previous Month</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
          <div className="p-3 bg-white/80 dark:bg-slate-800/80 rounded-xl">
            <span className="text-xs text-slate-500 dark:text-slate-400 block">August 2026 Total</span>
            <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
              {fmt(metrics.totalPrevMonth || 21300)}
            </span>
          </div>

          <div className="p-3 bg-white/80 dark:bg-slate-800/80 rounded-xl">
            <span className="text-xs text-slate-500 dark:text-slate-400 block">September 2026 Total</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {fmt(metrics.totalCurrentMonth || 18450)}
            </span>
          </div>

          <div className="p-3 bg-white/80 dark:bg-slate-800/80 rounded-xl">
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Difference</span>
            <span className={`text-lg font-black flex items-center gap-1 ${
              isLess ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
            }`}>
              {isLess ? <TrendingDown className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
              <span>{fmt(absDiff)} {isLess ? 'less' : 'more'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Monthly History List */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Previous Months Overview
        </h3>

        {loading ? (
          <div className="py-8 text-center text-slate-400">Loading history...</div>
        ) : (
          <div className="space-y-3">
            {monthlyTotals.map((item) => {
              const isSelected = selectedMonth === item.month && selectedYear === item.year;
              return (
                <div
                  key={`${item.year}-${item.month}`}
                  onClick={() => {
                    setSelectedMonth(item.month);
                    setSelectedYear(item.year);
                    setActiveTab('dashboard');
                  }}
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl font-bold text-xs ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}>
                      {monthNames[item.month - 1].substring(0, 3)}
                    </div>
                    <div>
                      <div className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        {monthNames[item.month - 1]} {item.year}
                      </div>
                      <div className={`text-xs ${isSelected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {item.count} expenses recorded
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-base font-black ${isSelected ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                      {fmt(item.total)}
                    </span>
                    <ArrowRight className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};
