import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { getSocket } from '../services/socket';
import {
  Bell,
  CheckCheck,
  Trash2,
  Receipt,
  Sparkles,
  UserCheck,
  X,
  AlertCircle
} from 'lucide-react';

const formatTimeAgo = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  const now = new Date();
  const diffInSec = Math.floor((now - date) / 1000);

  if (diffInSec < 60) return 'Just now';
  const diffInMin = Math.floor(diffInSec / 60);
  if (diffInMin < 60) return `${diffInMin}m ago`;
  const diffInHour = Math.floor(diffInMin / 60);
  if (diffInHour < 24) return `${diffInHour}h ago`;
  const diffInDays = Math.floor(diffInHour / 24);
  return `${diffInDays}d ago`;
};

export const NotificationBell = () => {
  const { user, room, isAdmin } = useAuth();
  const { currencySymbol, setActiveTab } = useExpenses();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const dropdownRef = useRef(null);

  const storageKey = room?._id
    ? `room_notifications_${room._id}`
    : 'room_notifications_general';

  // Load notifications from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setNotifications(JSON.parse(stored));
      } else {
        setNotifications([]);
      }
    } catch (e) {
      setNotifications([]);
    }
  }, [storageKey]);

  // Save to localStorage whenever notifications change
  const persistNotifications = (updatedList) => {
    setNotifications(updatedList);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updatedList.slice(0, 50)));
    } catch (e) {}
  };

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutside);
      document.addEventListener('touchstart', handleOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  // Listen to socket events for real-time notification storage
  useEffect(() => {
    if (!room?._id) return;
    const socket = getSocket();
    if (!socket) return;

    const handleExpenseCreated = (expense) => {
      if (!expense) return;
      const payerName = typeof expense.paidBy === 'object' && expense.paidBy?.name
        ? expense.paidBy.name
        : 'A roommate';
      const isSelf = (expense.paidBy?._id || expense.paidBy) === user?._id;

      const newNotif = {
        id: `exp_create_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        type: 'expense_created',
        title: isSelf ? 'You added an expense' : `${payerName} added an expense`,
        description: `"${expense.description || 'Expense'}" — ${currencySymbol}${Number(expense.amount || 0).toLocaleString('en-IN')} (${expense.category || 'General'})`,
        timestamp: new Date().toISOString(),
        read: false,
        amount: expense.amount
      };

      setNotifications((prev) => {
        const next = [newNotif, ...prev.filter(n => n.id !== newNotif.id)].slice(0, 50);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch (e) {}
        return next;
      });
    };

    const handleExpenseDeleted = (data) => {
      if (!data) return;
      const isSelf = data.deletedBy && user?.name &&
        data.deletedBy.trim().toLowerCase() === user.name.trim().toLowerCase();

      const newNotif = {
        id: `exp_del_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        type: 'expense_deleted',
        title: isSelf ? 'You deleted an expense' : `${data.deletedBy || 'Admin'} deleted an expense`,
        description: `"${data.description || 'Expense'}" — ${currencySymbol}${Number(data.amount || 0).toLocaleString('en-IN')}`,
        timestamp: new Date().toISOString(),
        read: false,
        amount: data.amount
      };

      setNotifications((prev) => {
        const next = [newNotif, ...prev.filter(n => n.id !== newNotif.id)].slice(0, 50);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch (e) {}
        return next;
      });
    };

    const handleJoinRequest = (data) => {
      if (isAdmin && data?.user) {
        const newNotif = {
          id: `join_req_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          type: 'join_request',
          title: 'New Room Join Request',
          description: `${data.user.name} (${data.user.email}) requested to join this room.`,
          timestamp: new Date().toISOString(),
          read: false
        };
        setNotifications((prev) => {
          const next = [newNotif, ...prev].slice(0, 50);
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch (e) {}
          return next;
        });
      }
    };

    socket.on('expense:created', handleExpenseCreated);
    socket.on('expense:deleted', handleExpenseDeleted);
    socket.on('room:join_request', handleJoinRequest);

    return () => {
      socket.off('expense:created', handleExpenseCreated);
      socket.off('expense:deleted', handleExpenseDeleted);
      socket.off('room:join_request', handleJoinRequest);
    };
  }, [room?._id, user?._id, user?.name, isAdmin, currencySymbol, storageKey]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    const updated = notifications.map(n => ({ ...n, read: true }));
    persistNotifications(updated);
  };

  const clearAllNotifications = () => {
    persistNotifications([]);
  };

  const removeNotification = (id) => {
    const updated = notifications.filter(n => n.id !== id);
    persistNotifications(updated);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen && unreadCount > 0) {
            markAllRead();
          }
        }}
        className={`relative p-2 rounded-xl border transition-all cursor-pointer touch-manipulation ${
          isOpen
            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-emerald-600 dark:hover:text-emerald-400'
        }`}
        title="Room Notifications (All room activity stored here)"
        aria-label="Notifications"
      >
        <Bell className="w-4 h-4" />
        
        {/* Unread Badge Count */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-black text-white ring-2 ring-white dark:ring-slate-900 animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-fade-in">
          
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>🔔 Room Notifications</span>
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {notifications.length > 0 && (
                <>
                  <button
                    onClick={markAllRead}
                    className="p-1 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Mark all as read"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={clearAllNotifications}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Clear all notifications"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {notifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mx-auto">
                  <Bell className="w-5 h-5 text-slate-400" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  No notifications yet
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  When you or your roommates log or delete expenses, notifications will appear here.
                </p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isDeleted = notif.type === 'expense_deleted';
                const isCreated = notif.type === 'expense_created';
                const isJoin = notif.type === 'join_request';

                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      setActiveTab('expenses');
                      setIsOpen(false);
                    }}
                    className={`p-3.5 flex items-start gap-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer ${
                      !notif.read ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${
                      isDeleted
                        ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-400'
                        : isJoin
                        ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400'
                        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400'
                    }`}>
                      {isDeleted ? (
                        <Trash2 className="w-4 h-4" />
                      ) : isJoin ? (
                        <UserCheck className="w-4 h-4" />
                      ) : (
                        <Receipt className="w-4 h-4" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {notif.title}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {formatTimeAgo(notif.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                        {notif.description}
                      </p>
                    </div>

                    {/* Delete single notification */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeNotification(notif.id);
                      }}
                      className="text-slate-300 hover:text-slate-500 dark:hover:text-slate-200 p-0.5 cursor-pointer"
                      title="Dismiss notification"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-center">
              <button
                onClick={() => {
                  setActiveTab('expenses');
                  setIsOpen(false);
                }}
                className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Go to Expenses View →
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

