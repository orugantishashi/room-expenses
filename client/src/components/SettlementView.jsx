import React from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { Scale, ArrowRight, CheckCircle2, User, ShieldCheck, DollarSign } from 'lucide-react';
import confetti from 'canvas-confetti';

export const SettlementView = () => {
  const { dashboardData, currencySymbol, selectedMonth, selectedYear, monthNames } = useExpenses();

  if (!dashboardData) return null;

  const { settlement, whoPaid } = dashboardData;
  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-6 h-6 text-emerald-500" />
            <span>Member Settlement — Who Owes Whom</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Equal split calculated for shared room expenses in {monthNames[selectedMonth - 1]} {selectedYear}.
          </p>
        </div>

        <button
          onClick={triggerConfetti}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 font-bold text-xs border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Celebrate Settlement 🎉</span>
        </button>
      </div>

      {/* Simplified Settlement Action Box (Primary Focus) */}
      <div className="glass-card rounded-2xl p-6 bg-gradient-to-br from-emerald-50/50 via-teal-50/30 to-white dark:from-emerald-950/30 dark:via-slate-900 dark:to-slate-900 border border-emerald-200 dark:border-emerald-800 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          <span>Simplified Transfers Required</span>
        </h3>

        {settlement.transfers && settlement.transfers.length > 0 ? (
          <div className="space-y-3">
            {settlement.transfers.map((t, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700"
              >
                <div className="flex items-center gap-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 font-bold">
                      {t.from}
                    </span>
                    <span className="text-xs text-slate-400 font-normal">owes</span>
                  </div>
                  <ArrowRight className="w-5 h-5 text-emerald-500" />
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
                      {t.to}
                    </span>
                  </div>
                </div>

                <div className="text-base font-black text-slate-900 dark:text-white">
                  {fmt(t.amount)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-white dark:bg-slate-800/60 rounded-xl space-y-2">
            <span className="text-3xl">🎉</span>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No Outstanding Debts!
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All 3 room members have paid equal amounts towards shared expenses for this month.
            </p>
          </div>
        )}
      </div>

      {/* Member Balances Table Overview */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Member Balance Breakdown
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {settlement.memberBalances.map((mb) => {
            const isCreditor = mb.netBalance > 0.01;
            const isDebtor = mb.netBalance < -0.01;

            return (
              <div
                key={mb._id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <User className="w-4 h-4 text-emerald-500" />
                    <span>{mb.name}</span>
                  </span>
                  <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${
                    isCreditor
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      : isDebtor
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  }`}>
                    {isCreditor ? 'Receives' : isDebtor ? 'Owes' : 'Settled'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Paid Shared:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{fmt(mb.paidShared)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Equal Share:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{fmt(mb.equalShare)}</strong>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-700 font-bold text-sm">
                    <span>Net Balance:</span>
                    <span className={isCreditor ? 'text-emerald-600 dark:text-emerald-400' : isDebtor ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600'}>
                      {isCreditor ? `+${fmt(mb.netBalance)}` : isDebtor ? `-${fmt(Math.abs(mb.netBalance))}` : fmt(0)}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                  {isCreditor && `Should receive ${fmt(mb.netBalance)}`}
                  {isDebtor && `Owes ${fmt(Math.abs(mb.netBalance))}`}
                  {!isCreditor && !isDebtor && 'Fair share settled'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shared vs Personal Expense Explanation Box */}
      <div className="glass-card rounded-2xl p-5 space-y-2 text-xs text-slate-600 dark:text-slate-400">
        <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <DollarSign className="w-4 h-4 text-emerald-500" />
          <span>How Shared vs Personal Expenses Work:</span>
        </h4>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Shared Expenses</strong> (Rent, Groceries, Electricity) are summed and divided equally among 3 members.</li>
          <li><strong>Personal Expenses</strong> (Personal Shopping, Medicine) are tracked for individual record-keeping and excluded from the shared settlement calculation.</li>
        </ul>
      </div>

    </div>
  );
};
