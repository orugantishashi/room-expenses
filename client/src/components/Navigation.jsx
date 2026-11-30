import React, { useState } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import {
  LayoutDashboard,
  Receipt,
  PlusCircle,
  Scale,
  PieChart,
  Bell,
  Settings,
  History,
  MoreHorizontal,
  X,
  PiggyBank
} from 'lucide-react';

export const Navigation = () => {
  const { activeTab, setActiveTab, openAddModal, reminders } = useExpenses();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const unpaidRemindersCount = reminders ? reminders.filter(r => !r.isPaid).length : 0;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'savings', label: 'Savings', icon: PiggyBank },
    { id: 'settlement', label: 'Settlement', icon: Scale },
    { id: 'history', label: 'History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: PieChart },
    { id: 'reminders', label: 'Reminders', icon: Bell, badge: unpaidRemindersCount },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const handleMobileTab = (tabId) => {
    setActiveTab(tabId);
    setShowMoreMenu(false);
  };

  return (
    <>
      {/* Desktop Navigation Header Bar */}
      <nav className="hidden md:block bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors sticky top-[61px] z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex space-x-1 py-2 overflow-x-auto scrollbar-none">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.badge > 0 && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-emerald-500 text-white dark:bg-emerald-600' : 'bg-rose-500 text-white'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Quick Add CTA Button */}
            <button
              onClick={() => openAddModal()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer active:scale-98"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Expense</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Top Scrollable Pills Bar */}
      <div className="md:hidden sticky top-[95px] z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1.5 min-w-max">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleMobileTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Bottom Thumb Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 py-2 shadow-lg">
        <div className="flex items-center justify-between max-w-sm mx-auto">
          
          {/* Dashboard */}
          <button
            onClick={() => handleMobileTab('dashboard')}
            className={`flex flex-col items-center py-1 px-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'dashboard' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mb-0.5" />
            <span>Home</span>
          </button>

          {/* Expenses */}
          <button
            onClick={() => handleMobileTab('expenses')}
            className={`flex flex-col items-center py-1 px-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'expenses' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <Receipt className="w-5 h-5 mb-0.5" />
            <span>Expenses</span>
          </button>

          {/* Center Add Expense Button */}
          <button
            onClick={() => openAddModal()}
            className="flex flex-col items-center justify-center -mt-5 w-12 h-12 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md active:scale-95 transition-all"
            title="Add Expense"
          >
            <PlusCircle className="w-6 h-6" />
          </button>

          {/* Settlement */}
          <button
            onClick={() => handleMobileTab('settlement')}
            className={`flex flex-col items-center py-1 px-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === 'settlement' ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <Scale className="w-5 h-5 mb-0.5" />
            <span>Split</span>
          </button>

          {/* More Menu Trigger */}
          <button
            onClick={() => setShowMoreMenu(!showMoreMenu)}
            className={`flex flex-col items-center py-1 px-2.5 text-[11px] font-semibold transition-colors relative ${
              ['savings', 'history', 'analytics', 'reminders', 'settings'].includes(activeTab)
                ? 'text-slate-900 dark:text-white font-bold'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            <MoreHorizontal className="w-5 h-5 mb-0.5" />
            <span>More</span>
            {unpaidRemindersCount > 0 && (
              <span className="absolute top-0 right-2 w-2 h-2 bg-rose-500 rounded-full"></span>
            )}
          </button>

        </div>
      </div>

      {/* Mobile "More" Slide-up Drawer */}
      {showMoreMenu && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end animate-fade-in" onClick={() => setShowMoreMenu(false)}>
          <div
            className="w-full bg-white dark:bg-slate-900 rounded-t-3xl p-5 border-t border-slate-200 dark:border-slate-800 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white">All Features</h3>
              <button
                onClick={() => setShowMoreMenu(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => handleMobileTab('savings')}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 font-semibold text-xs transition-all ${
                  activeTab === 'savings'
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <PiggyBank className="w-5 h-5" />
                </div>
                <span>Savings</span>
              </button>

              <button
                onClick={() => handleMobileTab('analytics')}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 font-semibold text-xs transition-all ${
                  activeTab === 'analytics'
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                  <PieChart className="w-5 h-5" />
                </div>
                <span>Analytics</span>
              </button>

              <button
                onClick={() => handleMobileTab('reminders')}
                className={`p-3.5 rounded-2xl border flex items-center justify-between font-semibold text-xs transition-all ${
                  activeTab === 'reminders'
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                    <Bell className="w-5 h-5" />
                  </div>
                  <span>Reminders</span>
                </div>
                {unpaidRemindersCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white">
                    {unpaidRemindersCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleMobileTab('history')}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 font-semibold text-xs transition-all ${
                  activeTab === 'history'
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                  <History className="w-5 h-5" />
                </div>
                <span>History</span>
              </button>

              <button
                onClick={() => handleMobileTab('settings')}
                className={`p-3.5 rounded-2xl border flex items-center gap-3 font-semibold text-xs transition-all ${
                  activeTab === 'settings'
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="p-2 rounded-xl bg-slate-500/10 text-slate-400">
                  <Settings className="w-5 h-5" />
                </div>
                <span>Settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
