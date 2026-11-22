import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useExpenses } from '../context/ExpenseContext';
import { getSocket } from '../services/socket';
import { Bell, X, Receipt, ArrowUpRight, Sparkles, Trash2 } from 'lucide-react';

// Shared persistent AudioContext to satisfy modern browser autoplay policies
let sharedAudioCtx = null;

const getAudioContext = () => {
  if (!sharedAudioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      sharedAudioCtx = new AudioContextClass();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
};

// Listen once for first user interaction (click/touch/keydown) to unlock Web Audio on mobile/Chrome
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('touchstart', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('click', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
}

// Clear and vibrant 2-tone chime for notifications
const playNotificationSound = () => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';

    // Tone 1: D5 (587.33 Hz) jumping to A5 (880 Hz)
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);

    // Tone 2: A4 (440 Hz) transitioning to E5 (659.25 Hz)
    osc2.frequency.setValueAtTime(440, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(659.25, now + 0.2);

    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.5);
    osc2.stop(now + 0.5);
  } catch (e) {
    console.warn('Audio playback error:', e);
  }
};

export const ExpenseNotificationBanner = () => {
  const { user, room } = useAuth();
  const { currencySymbol, setActiveTab } = useExpenses();
  const [notification, setNotification] = useState(null);

  useEffect(() => {
    if (!room?._id) return;
    const socket = getSocket();
    if (!socket) return;

    const handleExpenseCreated = (expense) => {
      if (!expense) return;

      const payerId = typeof expense.paidBy === 'object' ? expense.paidBy?._id : expense.paidBy;
      const creatorId = typeof expense.createdBy === 'object' ? expense.createdBy?._id : expense.createdBy;

      // Only notify if someone else in the room created / paid this expense
      if (payerId !== user?._id && creatorId !== user?._id) {
        const payerName = typeof expense.paidBy === 'object' && expense.paidBy?.name
          ? expense.paidBy.name
          : 'A roommate';

        setNotification({
          id: expense._id || Date.now(),
          type: 'created',
          payerName,
          description: expense.description || 'New Expense',
          amount: expense.amount || 0,
          category: expense.category || 'General',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });

        playNotificationSound();
      }
    };

    const handleExpenseDeleted = (data) => {
      if (!data) return;
      if (data.notify === false) return;

      const isSelf = Boolean(
        data.deletedBy && user?.name &&
        data.deletedBy.trim().toLowerCase() === user.name.trim().toLowerCase()
      );

      setNotification({
        id: Date.now(),
        type: 'deleted',
        isSelf,
        deletedBy: isSelf ? 'You' : (data.deletedBy || 'A roommate'),
        description: data.description || 'Expense',
        amount: data.amount || 0,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });

      playNotificationSound();
    };

    socket.on('expense:created', handleExpenseCreated);
    socket.on('expense:deleted', handleExpenseDeleted);

    return () => {
      socket.off('expense:created', handleExpenseCreated);
      socket.off('expense:deleted', handleExpenseDeleted);
    };
  }, [room?._id, user?._id, user?.name]);

  // Auto-dismiss after 6.5 seconds
  useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => {
      setNotification(null);
    }, 6500);
    return () => clearTimeout(timer);
  }, [notification]);

  if (!notification) return null;

  const isDeleted = notification.type === 'deleted';

  return (
    <div className="fixed top-4 right-4 z-50 max-w-sm w-full mx-auto p-2 animate-bounce-subtle pointer-events-auto">
      <div className={`bg-slate-900/95 text-white rounded-2xl p-4 shadow-2xl border backdrop-blur-lg flex items-start gap-3.5 relative overflow-hidden ring-1 ${
        isDeleted ? 'border-rose-500/40 ring-rose-500/30' : 'border-emerald-500/40 ring-emerald-500/30'
      }`}>
        
        {/* Glow accent */}
        <div className={`absolute top-0 left-0 right-0 h-1 animate-pulse ${
          isDeleted ? 'bg-gradient-to-r from-rose-500 via-orange-400 to-amber-500' : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-500'
        }`} />

        {/* Icon */}
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 shadow-lg mt-0.5 ${
          isDeleted
            ? 'bg-gradient-to-tr from-rose-500 to-orange-400 text-white shadow-rose-500/30'
            : 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/30'
        }`}>
          {isDeleted ? <Trash2 className="w-5 h-5 text-white" /> : <Receipt className="w-5 h-5 text-slate-950" />}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pr-6">
          <div className="flex items-center gap-1.5 mb-1">
            <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1 ${
              isDeleted
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}>
              {isDeleted ? (
                <>
                  <Trash2 className="w-2.5 h-2.5" /> Expense Deleted
                </>
              ) : (
                <>
                  <Sparkles className="w-2.5 h-2.5" /> Room Expense
                </>
              )}
            </span>
            <span className="text-[11px] text-slate-400">{notification.time}</span>
          </div>

          <p className="text-xs font-bold text-slate-200 leading-snug">
            <span className={isDeleted ? 'text-rose-400 font-extrabold' : 'text-emerald-400 font-extrabold'}>
              {isDeleted ? (notification.isSelf ? 'You' : notification.deletedBy) : notification.payerName}
            </span>{' '}
            {isDeleted
              ? (notification.isSelf ? 'deleted an expense (all room members alerted):' : 'deleted an expense:')
              : 'added a new expense:'}
          </p>

          <p className="text-sm font-black text-white truncate mt-0.5">
            "{notification.description}"
          </p>

          <div className="flex items-center gap-2 mt-2">
            <span className={`text-base font-black ${isDeleted ? 'text-rose-400 line-through' : 'text-emerald-400'}`}>
              {currencySymbol}{Number(notification.amount).toLocaleString('en-IN')}
            </span>
            {!isDeleted && (
              <span className="text-[10px] font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                {notification.category}
              </span>
            )}
            <button
              onClick={() => {
                setActiveTab('expenses');
                setNotification(null);
              }}
              className="text-[11px] font-bold text-emerald-400 hover:text-emerald-300 ml-auto flex items-center gap-0.5 cursor-pointer underline"
            >
              <span>View list</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={() => setNotification(null)}
          className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          title="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>

      </div>
    </div>
  );
};

