import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ExpenseProvider, useExpenses } from './context/ExpenseContext';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { ExpenseList } from './components/ExpenseList';
import { SettlementView } from './components/SettlementView';
import { MonthlyHistoryView } from './components/MonthlyHistoryView';
import { CategoryAnalyticsView } from './components/CategoryAnalyticsView';
import { BillRemindersView } from './components/BillRemindersView';
import { SavingsView } from './components/SavingsView';
import { SettingsView } from './components/SettingsView';
import { AddExpenseModal } from './components/AddExpenseModal';
import { AuthView } from './components/AuthView';
import { RoomOnboardingView } from './components/RoomOnboardingView';
import { ExpenseNotificationBanner } from './components/ExpenseNotificationBanner';

const MainLayout = ({ isDarkMode, setIsDarkMode }) => {
  const { user, room, pendingRoom } = useAuth();
  const { activeTab } = useExpenses();

  // If no user is logged in → show modern Login & Register Interface
  if (!user) {
    return <AuthView />;
  }

  // If user is logged in but waiting for approval or has no room yet
  if (!room || pendingRoom) {
    return <RoomOnboardingView />;
  }

  // User is logged in and belongs to an active room → show main dashboard
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <Header isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
      <Navigation />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-safe">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'expenses' && <ExpenseList />}
        {activeTab === 'savings' && <SavingsView />}
        {activeTab === 'settlement' && <SettlementView />}
        {activeTab === 'history' && <MonthlyHistoryView />}
        {activeTab === 'analytics' && <CategoryAnalyticsView />}
        {activeTab === 'reminders' && <BillRemindersView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* Global Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 py-4 px-4 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-700 dark:text-slate-300 text-center sm:text-left">
              © 2026 EquiRoom. All Rights Reserved.
            </p>
            <p className="text-[11px] text-slate-400 text-center sm:text-left">
              Personal & Room Expenses, Simplified.
            </p>
          </div>
          <div className="flex items-center gap-1.5 font-medium">
            <span>Support:</span>
            <a
              href="mailto:solodeveloper.team@gmail.com"
              className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline"
            >
              solodeveloper.team@gmail.com
            </a>
          </div>
        </div>
      </footer>

      <AddExpenseModal />
      <ExpenseNotificationBanner />
    </div>
  );
};

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
        document.documentElement.style.backgroundColor = '#090d16';
        localStorage.setItem('theme', 'dark');
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', '#090d16');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.style.backgroundColor = '#f8fafc';
        localStorage.setItem('theme', 'light');
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) metaTheme.setAttribute('content', '#10b981');
      }
    } catch (e) {}
  }, [isDarkMode]);

  return (
    <AuthProvider>
      <ExpenseProvider>
        <MainLayout isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
      </ExpenseProvider>
    </AuthProvider>
  );
}
