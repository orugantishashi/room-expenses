import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { PendingRequestsModal } from './PendingRequestsModal';
import { NotificationBell } from './NotificationBell';
import {
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Copy,
  Check,
  Home,
  Sparkles,
  Crown,
  ChevronDown,
  ShieldCheck,
  LogOut,
  Users,
  Settings,
  User
} from 'lucide-react';

export const Header = ({ isDarkMode, setIsDarkMode }) => {
  const { user, room, isAdmin, pendingRequests, logout } = useAuth();
  const { selectedMonth, selectedYear, monthNames, changeMonth, setActiveTab } = useExpenses();
  const [copiedCode, setCopiedCode] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showRequestsModal, setShowRequestsModal] = useState(false);
  const profileMenuRef = useRef(null);

  // Close profile dropdown when tapping/clicking outside or pressing Escape
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowProfileMenu(false);
      }
    };
    if (showProfileMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [showProfileMenu]);

  const copyRoomCode = () => {
    if (room?.roomCode) {
      navigator.clipboard.writeText(room.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5">
          
          {/* Main Row */}
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            
            {/* Logo & Info */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 shrink-0">
                <Home className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm sm:text-lg font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-600 dark:from-white dark:via-slate-200 dark:to-emerald-400 bg-clip-text text-transparent truncate">
                    Room Expense Tracker
                  </h1>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                    <Sparkles className="w-3 h-3" /> Live
                  </span>
                </div>
                {room && (
                  <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{room.roomName}</span>
                    <span>•</span>
                    <button
                      onClick={copyRoomCode}
                      title="Click to copy Room Code"
                      className="inline-flex items-center gap-1 font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 transition-colors cursor-pointer"
                    >
                      <span>Code: {room.roomCode}</span>
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    </button>
                    {isAdmin && (
                      <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        Admin
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Month Selector Controls */}
            {room && (
              <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-800/90 rounded-xl p-1 border border-slate-200 dark:border-slate-700 shadow-inner">
                <button
                  onClick={() => changeMonth('prev')}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-emerald-600 transition-colors"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="px-3 text-center min-w-[120px]">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block leading-tight">
                    {monthNames[selectedMonth - 1]} {selectedYear}
                  </span>
                </div>

                <button
                  onClick={() => changeMonth('next')}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-emerald-600 transition-colors"
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              
              {/* Admin Pending Join Requests Button */}
              {isAdmin && pendingRequests.length > 0 && (
                <button
                  onClick={() => setShowRequestsModal(true)}
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 text-xs font-bold transition-all cursor-pointer animate-pulse"
                  title={`${pendingRequests.length} pending join request(s)`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span className="hidden xs:inline sm:inline">Join Requests</span>
                  <span className="px-1.5 py-0.2 bg-amber-500 text-slate-950 rounded-full font-black text-[10px]">
                    {pendingRequests.length}
                  </span>
                </button>
              )}

              {/* Notification Bell (Stores & displays all room activity) */}
              {room && <NotificationBell />}

              {/* Dark mode button */}
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-amber-500 dark:hover:text-amber-400 transition-colors cursor-pointer touch-manipulation"
                title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* User Account Menu */}
              <div className="relative" ref={profileMenuRef}>
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer touch-manipulation"
                  title="Account Details"
                >
                  <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold text-xs shadow-xs">
                    {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="text-left hidden xs:block sm:block">
                    <span className="text-[9px] uppercase font-bold tracking-wider text-slate-400 block leading-none">
                      {isAdmin ? 'Admin' : 'Member'}
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-white leading-tight">
                      {user?.name || 'Member'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {/* Profile Dropdown Menu */}
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 animate-fade-in">
                    
                    <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="text-xs font-bold text-slate-800 dark:text-white block">{user?.name}</span>
                      <span className="text-[11px] text-slate-400 block truncate">{user?.email}</span>
                      {room && (
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] font-mono text-emerald-500 font-bold">
                          <span>Room: {room.roomCode}</span>
                          {isAdmin && <span className="text-[10px] text-amber-500">(Admin)</span>}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setActiveTab('settings');
                        setShowProfileMenu(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Settings className="w-4 h-4 text-emerald-500" />
                      <span>Profile & Settings</span>
                    </button>

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setShowRequestsModal(true);
                          setShowProfileMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 mt-0.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-emerald-500" />
                          <span>Review Join Requests</span>
                        </div>
                        {pendingRequests.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[10px]">
                            {pendingRequests.length}
                          </span>
                        )}
                      </button>
                    )}

                    {/* Sign out */}
                    <div className="pt-1.5 mt-1.5 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          logout();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>

                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Mobile Row 2: Month Navigation & Room Code Badge */}
          {room && (
            <div className="flex sm:hidden items-center justify-between pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                <span className="font-semibold text-slate-700 dark:text-slate-300 truncate">{room.roomName}</span>
                <button
                  onClick={copyRoomCode}
                  className="font-mono font-bold text-[10px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-500" /> : room.roomCode}
                </button>
              </div>

              {/* Mobile Month Switcher */}
              <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 border border-slate-200 dark:border-slate-700">
                <button
                  onClick={() => changeMonth('prev')}
                  className="p-1 text-slate-600 dark:text-slate-300"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-bold px-2 text-slate-800 dark:text-slate-200">
                  {monthNames[selectedMonth - 1].slice(0, 3)} {selectedYear}
                </span>
                <button
                  onClick={() => changeMonth('next')}
                  className="p-1 text-slate-600 dark:text-slate-300"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

        </div>
      </header>

      {/* Admin Join Requests Modal */}
      <PendingRequestsModal
        isOpen={showRequestsModal}
        onClose={() => setShowRequestsModal(false)}
      />
    </>
  );
};
