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
import { SettingsView } from './components/SettingsView';
import { AddExpenseModal } from './components/AddExpenseModal';
import { DashboardSelector } from './components/DashboardSelector';

const MainLayout = ({ isDarkMode, setIsDarkMode }) => {
  const { user, loading: authLoading } = useAuth();
  const { activeTab } = useExpenses();

  // Show spinner while loading auth state
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-emerald-500 border-t-transparent"></div>
          <span className="text-sm font-semibold tracking-wider uppercase text-emerald-400">Loading...</span>
        </div>
      </div>
    );
  }

  // If no user is logged in → show the 3-member selector screen
  if (!user) {
    return <DashboardSelector />;
  }

  // User is logged in → show main dashboard
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-200">
      <Header isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
      <Navigation />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-safe">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'expenses' && <ExpenseList />}
        {activeTab === 'settlement' && <SettlementView />}
        {activeTab === 'history' && <MonthlyHistoryView />}
        {activeTab === 'analytics' && <CategoryAnalyticsView />}
        {activeTab === 'reminders' && <BillRemindersView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      <AddExpenseModal />
    </div>
  );
};

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('theme') === 'dark' || window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  return (
    <AuthProvider>
      <ExpenseProvider>
        <MainLayout isDarkMode={isDarkMode} setIsDarkMode={setIsDarkMode} />
      </ExpenseProvider>
    </AuthProvider>
  );
}
