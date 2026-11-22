import React from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { LoadingScreen } from './LoadingScreen';
import { Scale, ArrowRight, CheckCircle2, User, Info, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

export const SettlementView = () => {
  const { dashboardData, currencySymbol, selectedMonth, selectedYear, monthNames } = useExpenses();

  if (!dashboardData) {
    return <LoadingScreen message="Calculating split settlements & balances..." emoji="⚖️" />;
  }

  const { settlement } = dashboardData;
  const fmt = (val) => `${currencySymbol}${Number(val || 0).toLocaleString('en-IN')}`;

  const triggerConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 }
    });
  };

  const transfersCount = settlement.transfers ? settlement.transfers.length : 0;

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header Banner */}
      <div className="unslop-card rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-500" />
            <span>Settlement Ledger — {monthNames[selectedMonth - 1]} {selectedYear}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Equal split calculation based on shared flat payments. Minimizes redundant transactions.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {transfersCount === 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 text-xs font-bold">
              <Check className="w-3.5 h-3.5" />
              <span>All Debts Settled</span>
            </span>
          ) : (
            <button
              onClick={triggerConfetti}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-xs"
            >
              <span>Celebration Burst</span>
            </button>
          )}
        </div>
      </div>

      {/* Simplified Settlement Action Box (Primary Focus) */}
      <div className="unslop-card rounded-2xl p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Recommended Direct Transfers</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transfer these exact amounts to completely settle all shared expenses for this month.
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 tabular-nums">
            {transfersCount} {transfersCount === 1 ? 'transfer' : 'transfers'}
          </span>
        </div>

        {transfersCount > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {settlement.transfers.map((t, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="px-2 py-1 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                      {t.from}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="px-2 py-1 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                      {t.to}
                    </span>
                  </div>
                </div>

                <div className="text-base font-black text-slate-900 dark:text-white font-mono tabular-nums tracking-tight">
                  {fmt(t.amount)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-2">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No Outstanding Transfers Required
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              All room members have balanced contributions for shared expenses in this billing period.
            </p>
          </div>
        )}
      </div>

      {/* Member Balances Table Overview */}
      <div className="unslop-card rounded-2xl p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="space-y-0.5 border-b border-slate-200 dark:border-slate-800/80 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Individual Standing & Balances
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Breakdown of paid shared amounts versus calculated equal share per flatmate.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {settlement.memberBalances.map((mb) => {
            const isCreditor = mb.netBalance > 0.01;
            const isDebtor = mb.netBalance < -0.01;

            return (
              <div
                key={mb._id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{mb.name}</span>
                  </span>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    isCreditor
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                      : isDebtor
                      ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}>
                    {isCreditor ? 'Receives' : isDebtor ? 'Owes' : 'Settled'}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-500">Paid Shared:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{fmt(mb.paidShared)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-sans text-slate-500">Equal Share:</span>
                    <strong className="text-slate-800 dark:text-slate-200">{fmt(mb.equalShare)}</strong>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800 font-bold text-xs">
                    <span className="font-sans">Net Standing:</span>
                    <span className={isCreditor ? 'text-emerald-600 dark:text-emerald-400' : isDebtor ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600'}>
                      {isCreditor ? `+${fmt(mb.netBalance)}` : isDebtor ? `-${fmt(Math.abs(mb.netBalance))}` : fmt(0)}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5 border-t border-slate-100 dark:border-slate-800/40">
                  {isCreditor && `Entitled to receive ${fmt(mb.netBalance)}`}
                  {isDebtor && `Needs to pay ${fmt(Math.abs(mb.netBalance))}`}
                  {!isCreditor && !isDebtor && 'Exact fair share met'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shared vs Personal Expense Explanation Box */}
      <div className="unslop-card rounded-2xl p-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-slate-400" />
          <span>Accounting Policy Note</span>
        </h4>
        <p className="leading-relaxed">
          <strong>Shared Expenses</strong> are pooled and divided equally across all active flatmates. <strong>Personal Expenses</strong> are tracked for individual record-keeping and excluded from the room balance calculation.
        </p>
      </div>

    </div>
  );
};
