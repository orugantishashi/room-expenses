import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { expenseAPI } from '../services/api';
import { LoadingScreen } from './LoadingScreen';
import { History, TrendingUp, TrendingDown, ArrowRight, Calendar } from 'lucide-react';

export const MonthlyHistoryView = ({ setActiveTab }) => {
  const {
    currencySymbol,
    selectedMonth,
    selectedYear,
    setSelectedMonth,
    setSelectedYear,
    monthNames,
    dashboardData
  } = useExpenses();

  const [monthlyTotals, setMonthlyTotals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistoryTotals = async () => {
      setLoading(true);
      const now = new Date();
      const curM = now.getMonth() + 1;
      const curY = now.getFullYear();
      const historyList = [];

      for (let i = 0; i < 6; i++) {
        let m = curM - i;
        let y = curY;
        while (m <= 0) {
          m += 12;
          y -= 1;
        }
        historyList.push({ month: m, year: y });
      }

      const results = await Promise.all(
        historyList.map(async (item) => {
          try {
            const res = await expenseAPI.getExpenses({ month: item.month, year: item.year });
            const total = res.data && res.data.success && res.data.data
              ? res.data.data.reduce((s, e) => s + (Number(e.amount) || 0), 0)
              : 0;
            return {
              ...item,
              total,
              count: res.data && res.data.data ? res.data.data.length : 0
            };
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

  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  const metrics = dashboardData?.metrics || {};
  const diff = metrics.monthDifference || 0;
  const absDiff = Math.abs(diff);
  const isLess = diff <= 0;

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Top Header */}
      <div className="unslop-card rounded-2xl p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          <History className="w-5 h-5 text-emerald-500" />
          <span>Historical Spending Archive</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Review previous months, compare expenditure trends, and switch billing cycles with one click.
        </p>
      </div>

      {/* "This Month vs Previous Month" Comparison Box */}
      <div className="unslop-card rounded-2xl p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5 border-b border-slate-200 dark:border-slate-800/80 pb-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" />
            <span>Month-over-Month Comparison</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current billing period vs prior calendar month.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Prior Month Total
            </span>
            <span className="text-base font-bold text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {fmt(metrics.totalPrevMonth || 0)}
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Current Month Total
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-white font-mono tabular-nums">
              {fmt(metrics.totalCurrentMonth || 0)}
            </span>
          </div>

          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
              Variance
            </span>
            <span className={`text-base font-bold flex items-center gap-1 font-mono tabular-nums ${
              isLess ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
            }`}>
              {isLess ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
              <span>{fmt(absDiff)} {isLess ? 'less' : 'more'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Monthly History List */}
      <div className="unslop-card rounded-2xl p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5 border-b border-slate-200 dark:border-slate-800/80 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Historical Billing Cycles
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any prior cycle to load its full dashboard, settlements, and expense records.
          </p>
        </div>

        {loading ? (
          <LoadingScreen message="Loading historical billing archives..." emoji="📜" />
        ) : (
          <div className="space-y-2">
            {monthlyTotals.map((item) => {
              const isSelected = selectedMonth === item.month && selectedYear === item.year;
              return (
                <div
                  key={`${item.year}-${item.month}`}
                  onClick={() => {
                    setSelectedMonth(item.month);
                    setSelectedYear(item.year);
                    if (setActiveTab) setActiveTab('dashboard');
                  }}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`px-2.5 py-1 rounded-md font-mono font-bold text-xs ${
                      isSelected ? 'bg-white/20 text-white dark:bg-slate-900/10 dark:text-slate-950' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}>
                      {monthNames[item.month - 1].substring(0, 3)}
                    </div>
                    <div>
                      <div className={`text-xs font-bold ${isSelected ? 'text-white dark:text-slate-950' : 'text-slate-900 dark:text-white'}`}>
                        {monthNames[item.month - 1]} {item.year}
                      </div>
                      <div className={`text-[11px] ${isSelected ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400'}`}>
                        <span className="font-mono tabular-nums">{item.count}</span> {item.count === 1 ? 'entry' : 'entries'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-bold font-mono tabular-nums ${isSelected ? 'text-white dark:text-slate-950' : 'text-slate-900 dark:text-white'}`}>
                      {fmt(item.total)}
                    </span>
                    <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? 'text-white dark:text-slate-950' : 'text-slate-400'}`} />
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
