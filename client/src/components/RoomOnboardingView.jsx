import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Key,
  Plus,
  ArrowRight,
  Clock,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  LogOut,
  Sparkles,
  Users
} from 'lucide-react';

export const RoomOnboardingView = () => {
  const { user, pendingRoom, joinRoom, createRoom, cancelJoinRequest, refreshUser, logout } = useAuth();
  const [mode, setMode] = useState('join'); // 'join' or 'create'
  
  const [roomCode, setRoomCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [formErr, setFormErr] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    setFormErr('');
    setFeedback('');

    if (!roomCode.trim()) {
      setFormErr('Please enter the 6-character room code');
      return;
    }

    setSubmitting(true);
    const res = await joinRoom(roomCode.trim());
    setSubmitting(false);

    if (res?.success) {
      if (res.pending) {
        setFeedback(res.message || 'Request submitted! Waiting for admin approval.');
      }
    } else {
      setFormErr(res?.message || 'Failed to join room');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormErr('');
    setFeedback('');

    if (!roomName.trim()) {
      setFormErr('Please enter a name for your room/flat');
      return;
    }

    setSubmitting(true);
    const res = await createRoom(roomName.trim(), customCode.trim());
    setSubmitting(false);

    if (!res?.success) {
      setFormErr(res?.message || 'Failed to create room');
    }
  };

  const handleCheckStatus = async () => {
    setChecking(true);
    await refreshUser();
    setTimeout(() => setChecking(false), 800);
  };

  const handleCancelRequest = async () => {
    setSubmitting(true);
    await cancelJoinRequest();
    setSubmitting(false);
  };

  // Case 1: Waiting for Room Admin Approval
  if (pendingRoom) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-100 dark:bg-slate-950 transition-colors duration-200">
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden p-6 sm:p-8 space-y-6">
          
          {/* Top user bar */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold text-sm">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">{user?.name}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">{user?.email}</span>
              </div>
            </div>
            <button
              onClick={logout}
              className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-rose-500 flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>

          {/* Pending Status Banner */}
          <div className="text-center space-y-3 py-2">
            <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-500 mx-auto flex items-center justify-center shadow-lg shadow-amber-500/10 animate-pulse">
              <Clock className="w-8 h-8" />
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Clock className="w-3.5 h-3.5" /> Approval Pending
            </span>

            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Join Request Sent!
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Your request to join <strong className="text-slate-900 dark:text-white">{pendingRoom.roomName || 'the room'}</strong> (Code:{' '}
              <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">{pendingRoom.roomCode}</span>) has been sent to the Room Admin.
            </p>
          </div>

          {/* Status info card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400">Room Name:</span>
              <span className="font-bold text-slate-900 dark:text-white">{pendingRoom.roomName || 'Flat Room'}</span>
            </div>
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400">Room Code:</span>
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">{pendingRoom.roomCode}</span>
            </div>
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400">Room Admin:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{pendingRoom.adminName || 'Admin'}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700/40 flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Real-time connected: As soon as admin approves, this screen will open your dashboard automatically!</span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <button
              onClick={handleCheckStatus}
              disabled={checking}
              className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
              <span>{checking ? 'Checking Status...' : 'Check Approval Status Now'}</span>
            </button>

            <button
              onClick={handleCancelRequest}
              disabled={submitting}
              className="w-full py-2.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800/80 font-bold text-xs transition-colors cursor-pointer"
            >
              Cancel Request & Try Another Room
            </button>
          </div>

        </div>
      </div>
    );
  }

  // Case 2: Not in a room -> Options to Join with Code or Create a New Room
  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 bg-slate-100 dark:bg-slate-950 transition-colors duration-200 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        
        {/* Top Header */}
        <div className="p-5 sm:p-8 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-center relative">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-200 dark:border-slate-800/60">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold text-xs">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Logged in as {user?.name}</span>
            </div>
            <button
              onClick={logout}
              className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-rose-500 flex items-center gap-1 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>

          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 mx-auto flex items-center justify-center mb-3 shadow-xl shadow-emerald-500/20 text-white">
            <Home className="w-7 h-7" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Welcome, {user?.name}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            To start tracking expenses, join your roommates' existing room or create a new room for your flat.
          </p>

          {/* Toggle Tabs */}
          <div className="flex max-w-md mx-auto mt-6 bg-slate-200 dark:bg-slate-950/80 p-1 rounded-2xl border border-slate-300 dark:border-slate-800">
            <button
              onClick={() => { setMode('join'); setFormErr(''); setFeedback(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'join'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span>Join Existing Room</span>
            </button>
            <button
              onClick={() => { setMode('create'); setFormErr(''); setFeedback(''); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'create'
                  ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Register a Room</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-8">
          {formErr && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{formErr}</span>
            </div>
          )}

          {feedback && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{feedback}</span>
            </div>
          )}

          {mode === 'join' ? (
            <form onSubmit={handleJoinSubmit} className="space-y-4 max-w-md mx-auto">
              <div className="text-left">
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Enter Room Code
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. BPN302"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    maxLength={10}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-lg uppercase tracking-widest font-black outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Ask your room creator/admin for their 6-character room code. When you submit, the admin will receive an approval request to add you.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                <span>{submitting ? 'Submitting Request...' : 'Send Request to Join'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateSubmit} className="space-y-4 max-w-md mx-auto">
              <div className="text-left">
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Room / Flat Name
                </label>
                <div className="relative">
                  <Home className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. Greenway Flat 302"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="text-left">
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Custom Room Code <span className="text-[11px] text-slate-400 normal-case">(Optional)</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Leave empty to auto-generate code"
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                    maxLength={8}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-sm uppercase tracking-wider outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400"
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  A unique code will be assigned to your room. You will be the Admin and can invite roommates by sharing this code.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                <span>{submitting ? 'Creating Room...' : 'Register Room & Enter'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

        </div>

      </div>
    </div>
  );
};
