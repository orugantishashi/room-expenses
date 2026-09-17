import React from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { PieChart as PieIcon, BarChart2, Tag } from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);

export const CategoryAnalyticsView = () => {
  const { dashboardData, currencySymbol, selectedMonth, selectedYear, monthNames } = useExpenses();

  if (!dashboardData) return null;

  const { categoryTotals } = dashboardData;
  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  const categoryEntries = Object.entries(categoryTotals || {}).sort((a, b) => b[1] - a[1]);
  const labels = categoryEntries.map(e => e[0]);
  const values = categoryEntries.map(e => e[1]);

  const colors = [
    '#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899',
    '#06b6d4', '#84cc16', '#f97316', '#6366f1', '#64748b'
  ];

  const chartData = {
    labels,
    datasets: [
      {
        label: 'Spending',
        data: values,
        backgroundColor: colors.slice(0, labels.length),
        borderWidth: 2,
        borderRadius: 8
      }
    ]
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => `${currencySymbol}${ctx.raw.toLocaleString('en-IN')}`
        }
      }
    },
    scales: {
      y: {
        ticks: {
          callback: (val) => `${currencySymbol}${val}`
        }
      }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header */}
      <div className="glass-card rounded-2xl p-6">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <PieIcon className="w-6 h-6 text-indigo-500" />
          <span>Category Expense Analytics</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Visual spending breakdown by category for {monthNames[selectedMonth - 1]} {selectedYear}.
        </p>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Donut Chart Card */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <PieIcon className="w-5 h-5 text-emerald-500" />
            <span>Distribution Donut</span>
          </h3>

          <div className="h-64 flex items-center justify-center">
            {labels.length > 0 ? (
              <Doughnut data={chartData} options={{ maintainAspectRatio: false }} />
            ) : (
              <div className="text-xs text-slate-400">No category expenses this month</div>
            )}
          </div>
        </div>

        {/* Bar Chart Card */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-blue-500" />
            <span>Category Ranking Bar Chart</span>
          </h3>

          <div className="h-64">
            {labels.length > 0 ? (
              <Bar data={chartData} options={barOptions} />
            ) : (
              <div className="text-xs text-slate-400 flex items-center justify-center h-full">No data available</div>
            )}
          </div>
        </div>

      </div>

      {/* Category List Details */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Tag className="w-5 h-5 text-teal-500" />
          <span>Category Spend Summary</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categoryEntries.map(([catName, amount], idx) => {
            const total = dashboardData.metrics.totalCurrentMonth || 1;
            const pct = Math.round((amount / total) * 100);

            return (
              <div
                key={catName}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: colors[idx % colors.length] }}
                    ></div>
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200">{catName}</span>
                  </div>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">{fmt(amount)}</span>
                </div>

                <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: colors[idx % colors.length]
                    }}
                  ></div>
                </div>

                <div className="text-[11px] text-slate-400 flex justify-between">
                  <span>{pct}% of month total</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
