import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Home, Plus, LogIn, Key, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

export const RoomModal = () => {
  const { user, createRoom, joinRoom, error } = useAuth();
  const [activeMode, setActiveMode] = useState('create'); // 'create' or 'join'
  
  const [roomName, setRoomName] = useState('Hyderabad Flat');
  const [roomCode, setRoomCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormErr('');

    if (activeMode === 'create' && !roomName.trim()) {
      setFormErr('Room name is required');
      return;
    }

    if (activeMode === 'join' && !roomCode.trim()) {
      setFormErr('Room code is required');
      return;
    }

    setSubmitting(true);
    let res;
    if (activeMode === 'create') {
      res = await createRoom(roomName.trim());
    } else {
      res = await joinRoom(roomCode.trim());
    }
    setSubmitting(false);

    if (!res?.success) {
      setFormErr(res?.message || 'Action failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        
        {/* Header */}
        <div className="bg-gradient-to-br from-emerald-600 via-teal-600 to-slate-900 p-6 text-white text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 mx-auto flex items-center justify-center mb-2">
            <Home className="w-6 h-6 text-emerald-300" />
          </div>
          <h2 className="text-xl font-extrabold">Welcome, {user?.name}!</h2>
          <p className="text-xs text-emerald-100/80 mt-1">
            Create a new room for your flat or join your roommates.
          </p>
        </div>

        {/* Toggle Mode */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => { setActiveMode('create'); setFormErr(''); }}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeMode === 'create'
                ? 'text-emerald-600 border-b-2 border-emerald-500 font-extrabold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            Create Room
          </button>
          <button
            onClick={() => { setActiveMode('join'); setFormErr(''); }}
            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              activeMode === 'join'
                ? 'text-emerald-600 border-b-2 border-emerald-500 font-extrabold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
            }`}
          >
            Join Existing Room
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          {(formErr || error) && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formErr || error}</span>
            </div>
          )}

          {activeMode === 'create' ? (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Room / Flat Name
              </label>
              <div className="relative">
                <Home className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. Hyderabad Flat"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                A unique 6-character room code will be generated for your roommates.
              </p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-400 mb-1">
                Enter Room Code
              </label>
              <div className="relative">
                <Key className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="e.g. HDF482"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-mono uppercase tracking-widest font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Ask the room creator for the 6-character code.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-lg shadow-emerald-500/25 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            <span>{submitting ? 'Connecting...' : activeMode === 'create' ? 'Create & Enter Room' : 'Join Room'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

        </form>
      </div>
    </div>
  );
};
