import React from 'react';

export const LoadingScreen = ({ message = 'Crunching your flat numbers...', emoji = '📊' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in text-center">
      {/* Playful Floating/Pulsing Emoji Badge */}
      <div className="relative mb-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 flex items-center justify-center text-3xl shadow-sm animate-bounce-subtle">
          <span>{emoji}</span>
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center shadow-xs">
          <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      </div>

      {/* Primary Message */}
      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 tracking-tight mb-1">
        {message}
      </h4>

      {/* Subtitle helper */}
      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
        Syncing real-time ledger records & room balances
      </p>
    </div>
  );
};

export default LoadingScreen;
