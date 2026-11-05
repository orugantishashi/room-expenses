import React, { useState, useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext';
import { useAuth } from '../context/AuthContext';
import { budgetAPI, categoryAPI, expenseAPI } from '../services/api';
import {
  Settings,
  Users,
  DollarSign,
  Tag,
  Download,
  Upload,
  Trash2,
  Plus,
  Check,
  AlertTriangle,
  RefreshCw,
  Copy,
  Crown,
  ShieldCheck,
  X,
  Clock,
  User,
  Mail,
  Lock,
  Edit3,
  Bell,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';

export const SettingsView = () => {
  const {
    categories,
    currencySymbol,
    setCurrencySymbol,
    selectedMonth,
    selectedYear,
    dashboardData,
    refreshData
  } = useExpenses();

  const {
    room,
    user,
    isAdmin,
    pendingRequests,
    approveRequest,
    rejectRequest,
    updateProfile,
    updateRoomSettings
  } = useAuth();

  const roomMembers = room?.members || [];
  const [processingUser, setProcessingUser] = useState(null);

  // 1. Profile state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [profileEmail, setProfileEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // 2. Room Name state
  const [roomNameInput, setRoomNameInput] = useState(room?.roomName || '');
  const [savingRoomName, setSavingRoomName] = useState(false);
  const [roomNameMsg, setRoomNameMsg] = useState('');

  // 3. Deletion policy & notify on delete state
  const [deletionPolicy, setDeletionPolicy] = useState(room?.deletionPolicy || 'anyone');
  const [notifyOnDelete, setNotifyOnDelete] = useState(room?.notifyOnDelete !== false);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [policyMsg, setPolicyMsg] = useState('');

  // 4. Budget & Category state
  const [budgetInput, setBudgetInput] = useState(dashboardData?.budget?.monthlyBudget || 25000);
  const [newCatName, setNewCatName] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);
  const [addingCat, setAddingCat] = useState(false);

  const [copiedCode, setCopiedCode] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [msg, setMsg] = useState('');

  // Sync state when props/room change
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setProfileEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (room) {
      setRoomNameInput(room.roomName || '');
      setDeletionPolicy(room.deletionPolicy || 'anyone');
      setNotifyOnDelete(room.notifyOnDelete !== false);
    }
  }, [room]);

  useEffect(() => {
    if (dashboardData?.budget?.monthlyBudget !== undefined) {
      setBudgetInput(dashboardData.budget.monthlyBudget);
    }
  }, [dashboardData?.budget?.monthlyBudget]);

  // Escape key handler for modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowClearModal(false);
    };
    if (showClearModal) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showClearModal]);

  // Profile submission handler
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');

    if (!profileName.trim()) {
      setProfileError('Please enter your name');
      return;
    }
    if (!profileEmail.trim()) {
      setProfileError('Please enter your email address');
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        setProfileError('New password must be at least 6 characters');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setProfileError('New passwords do not match');
        return;
      }
      if (!currentPassword) {
        setProfileError('Please provide your current password to set a new password');
        return;
      }
    }

    setSavingProfile(true);
    const res = await updateProfile({
      name: profileName.trim(),
      email: profileEmail.trim(),
      currentPassword: currentPassword || undefined,
      newPassword: newPassword || undefined
    });
    setSavingProfile(false);

    if (res.success) {
      setProfileMsg('Profile updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setTimeout(() => setProfileMsg(''), 4000);
    } else {
      setProfileError(res.message || 'Failed to update profile');
    }
  };

  // Room Name Update handler
  const handleUpdateRoomName = async (e) => {
    e.preventDefault();
    setRoomNameMsg('');
    if (!roomNameInput.trim()) return;

    setSavingRoomName(true);
    const res = await updateRoomSettings({ roomName: roomNameInput.trim() });
    setSavingRoomName(false);

    if (res.success) {
      setRoomNameMsg('Room name updated!');
      setTimeout(() => setRoomNameMsg(''), 3000);
    }
  };

  // Security Policy Update handler
  const handleSaveSecurityPolicy = async () => {
    setPolicyMsg('');
    setSavingPolicy(true);
    const res = await updateRoomSettings({
      deletionPolicy,
      notifyOnDelete
    });
    setSavingPolicy(false);

    if (res.success) {
      setPolicyMsg('Expense deletion security policy saved!');
      setTimeout(() => setPolicyMsg(''), 3000);
    }
  };

  const handleSaveBudget = async () => {
    if (!budgetInput || budgetInput <= 0) return;
    setSavingBudget(true);
    try {
      await budgetAPI.setBudget({
        amount: parseFloat(budgetInput),
        month: selectedMonth,
        year: selectedYear
      });
      refreshData();
      setMsg('Monthly budget updated!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      await categoryAPI.addCategory({ name: newCatName.trim() });
      setNewCatName('');
      refreshData();
    } catch (err) {
      console.error(err);
    } finally {
      setAddingCat(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await categoryAPI.deleteCategory(id);
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyCode = () => {
    if (room?.roomCode) {
      navigator.clipboard.writeText(room.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleImportJSON = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (Array.isArray(data)) {
          for (const item of data) {
            await expenseAPI.createExpense({
              amount: item.amount,
              description: item.description,
              category: item.category,
              paidBy: item.paidBy?._id || user._id,
              expenseType: item.expenseType || 'shared',
              date: item.date,
              notes: item.notes || ''
            });
          }
          refreshData();
          setMsg('Import successful!');
          setTimeout(() => setMsg(''), 3000);
        }
      } catch (err) {
        alert('Failed to parse JSON file');
      }
    };
    reader.readAsText(file);
  };

  const handleClearAllData = async () => {
    setClearing(true);
    try {
      const expensesRes = await expenseAPI.getExpenses({ month: selectedMonth, year: selectedYear });
      if (expensesRes.data.success) {
        for (const exp of expensesRes.data.data) {
          await expenseAPI.deleteExpense(exp._id);
        }
      }
      refreshData();
      setShowClearModal(false);
      setMsg('All month expenses cleared!');
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-16 md:pb-6">
      
      {/* Header */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-500" />
          <span>Room Settings & Profile Management</span>
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Update profile details, manage joined flat members, configure deletion & alert permissions, and set budget limits.
        </p>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-2 border border-emerald-300 dark:border-emerald-800">
          <Check className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          1. ADMIN & USER PROFILE CARD (Bug 3)
         ───────────────────────────────────────────────────────────── */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center font-bold">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{isAdmin ? 'Admin Profile & Account' : 'My Profile & Account'}</span>
                {isAdmin && (
                  <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                    Room Admin
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Change your name, email address, or update your login password.
              </p>
            </div>
          </div>
        </div>

        {profileMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>{profileMsg}</span>
          </div>
        )}

        {profileError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{profileError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Name */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                  placeholder="Your Name"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                <input
                  type="email"
                  value={profileEmail}
                  onChange={(e) => setProfileEmail(e.target.value)}
                  required
                  placeholder="name@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

          </div>

          {/* Change Password Sub-section */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-500" />
              <span>Change Password (Leave blank to keep current)</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <input
                  type="password"
                  placeholder="Current Password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400"
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="New Password (min 6)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400"
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Confirm New Password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs outline-none focus:ring-2 focus:ring-emerald-500 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>{savingProfile ? 'Saving Changes...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. ROOM MEMBERS INFO & JOINED PERSONS (Bug 3)
         ───────────────────────────────────────────────────────────── */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Room Members & Directory
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 text-xs font-black">
                  {roomMembers.length} {roomMembers.length === 1 ? 'Person' : 'Persons'} Joined
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Current flat: <strong className="text-slate-800 dark:text-slate-200">{room?.roomName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 transition-colors cursor-pointer"
            >
              <span>Room Code: <strong className="font-mono text-emerald-500">{room?.roomCode}</strong></span>
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            </button>
          </div>
        </div>

        {/* If Admin: Editable Room Name */}
        {isAdmin && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800">
            <form onSubmit={handleUpdateRoomName} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex-1">
                <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Rename Room / Flat Name (Admin only)
                </label>
                <input
                  type="text"
                  value={roomNameInput}
                  onChange={(e) => setRoomNameInput(e.target.value)}
                  placeholder="e.g. Skyline Residency 302"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={savingRoomName}
                className="px-4 py-2 mt-auto rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white font-bold text-xs shadow transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{savingRoomName ? 'Saving...' : 'Save Room Name'}</span>
              </button>
            </form>
            {roomNameMsg && (
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1.5 block">
                ✓ {roomNameMsg}
              </span>
            )}
          </div>
        )}

        {/* Joined Members Grid */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
            Joined Flat Members ({roomMembers.length})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {roomMembers.map((m, idx) => {
              const isCreator = (room?.createdBy?._id || room?.createdBy) === m._id;
              const isSelf = user?._id === m._id;
              return (
                <div
                  key={m._id}
                  className={`p-3.5 rounded-xl border space-y-1.5 transition-all ${
                    isSelf
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0 shadow-xs">
                        {m.name ? m.name.charAt(0).toUpperCase() : idx + 1}
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate block">
                          {m.name}
                          {isSelf && <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold ml-1">(You)</span>}
                        </span>
                      </div>
                    </div>
                    {isCreator ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 shrink-0">
                        <Crown className="w-3 h-3" /> Admin
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0">
                        Member
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate pl-10">
                    {m.email}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Admin Pending Join Requests Section */}
        {isAdmin && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-500" />
                <span>Pending Room Join Requests ({pendingRequests.length})</span>
              </h4>
              {pendingRequests.length > 0 && (
                <span className="text-[11px] font-bold text-amber-500 animate-pulse">
                  Approval required
                </span>
              )}
            </div>

            {pendingRequests.length === 0 ? (
              <p className="text-xs text-slate-400 italic bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                No pending requests. When roommates join with room code <strong className="font-mono text-emerald-500">{room?.roomCode}</strong>, they appear here for your approval.
              </p>
            ) : (
              <div className="space-y-2">
                {pendingRequests.map((req) => {
                  const u = req.user;
                  if (!u) return null;
                  const isBusy = processingUser === u._id;
                  return (
                    <div
                      key={u._id}
                      className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{u.name}</span>
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400">
                            Wants to join
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{u.email}</span>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          onClick={async () => {
                            setProcessingUser(u._id);
                            await rejectRequest(u._id);
                            setProcessingUser(null);
                          }}
                          disabled={isBusy}
                          className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          onClick={async () => {
                            setProcessingUser(u._id);
                            await approveRequest(u._id);
                            setProcessingUser(null);
                          }}
                          disabled={isBusy}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isBusy ? 'Approving...' : 'Approve'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. EXPENSE DELETION & NOTIFICATION SECURITY POLICY (Bug 6)
         ───────────────────────────────────────────────────────────── */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        
        <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 flex items-center justify-center font-bold">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>Expense Deletion Controls & Room Notifications</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure whether anyone can delete expenses or if Admin approval/creator permissions are required, plus notification popups.
            </p>
          </div>
        </div>

        {policyMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>{policyMsg}</span>
          </div>
        )}

        <div className="space-y-4">
          
          {/* Setting 1: Notify All Roommates on Deletion */}
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="space-y-0.5 pr-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Notify All Roommates When An Expense is Deleted
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                When enabled, an instant alert banner pops up for all other roommates whenever an expense is removed.
              </p>
            </div>
            
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={notifyOnDelete}
                onChange={(e) => setNotifyOnDelete(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:peer-focus:ring-emerald-800 peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          {/* Setting 2: Deletion Permission */}
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Expense Deletion Permission Policy
            </label>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Choose who has permission to remove logged expenses:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 transition-all ${
                deletionPolicy === 'anyone'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 text-emerald-900 dark:text-emerald-200 shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                <input
                  type="radio"
                  name="deletionPolicy"
                  value="anyone"
                  checked={deletionPolicy === 'anyone'}
                  onChange={() => setDeletionPolicy('anyone')}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold block">Anyone Can Delete</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Any flat roommate can delete expenses without restriction.
                  </span>
                </div>
              </label>

              <label className={`p-3 rounded-xl border cursor-pointer flex items-start gap-2.5 transition-all ${
                deletionPolicy === 'admin_only'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 text-emerald-900 dark:text-emerald-200 shadow-xs'
                  : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                <input
                  type="radio"
                  name="deletionPolicy"
                  value="admin_only"
                  checked={deletionPolicy === 'admin_only'}
                  onChange={() => setDeletionPolicy('admin_only')}
                  className="mt-0.5 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold block">Admin & Creator Only</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Only Room Admin or the person who added the expense can delete it.
                  </span>
                </div>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleSaveSecurityPolicy}
              disabled={savingPolicy}
              className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs shadow transition-all cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4 text-emerald-400" />
              <span>{savingPolicy ? 'Saving Policy...' : 'Save Deletion Policy'}</span>
            </button>
          </div>

        </div>

      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. MONTHLY BUDGET LIMIT & CURRENCY
         ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Monthly Budget Card */}
        <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-500" />
            <span>Monthly Budget ({currencySymbol})</span>
          </h3>

          <div className="flex items-center gap-3">
            <input
              type="number"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold text-base focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <button
              onClick={handleSaveBudget}
              disabled={savingBudget}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow transition-all cursor-pointer shrink-0"
            >
              {savingBudget ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </div>

        {/* Currency Symbol Selector */}
        <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-indigo-500" />
            <span>Currency Symbol</span>
          </h3>

          <div className="grid grid-cols-4 gap-2">
            {['₹', '$', '€', '£'].map((sym) => (
              <button
                key={sym}
                onClick={() => setCurrencySymbol(sym)}
                className={`py-2.5 rounded-xl font-bold text-base transition-all cursor-pointer ${
                  currencySymbol === sym
                    ? 'bg-emerald-500 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* ─────────────────────────────────────────────────────────────
          5. CUSTOM CATEGORIES MANAGER
         ───────────────────────────────────────────────────────────── */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Tag className="w-5 h-5 text-teal-500" />
          <span>Category Manager</span>
        </h3>

        <form onSubmit={handleAddCategory} className="flex gap-2">
          <input
            type="text"
            placeholder="Add new custom category..."
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="w-full px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            disabled={addingCat}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-600 text-white font-bold text-xs shadow transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {categories.map((c) => (
            <div
              key={c._id || c.name}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700"
            >
              <span>{c.name}</span>
              {c._id && (
                <button
                  onClick={() => handleDeleteCategory(c._id)}
                  className="text-slate-400 hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          6. DATA MANAGEMENT (Restore / Backup / Clear)
         ───────────────────────────────────────────────────────────── */}
      <div className="glass-card rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Data Backup & Management
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors cursor-pointer">
            <Upload className="w-4 h-4 text-indigo-500" />
            <span>Restore / Import JSON</span>
            <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
          </label>

          <button
            onClick={() => setShowClearModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-200 dark:border-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Month Data</span>
          </button>
        </div>
      </div>

      {/* Clear Confirmation Modal (with backdrop click & Escape key close) */}
      {showClearModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowClearModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 rounded-xl bg-rose-100 dark:bg-rose-950">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Clear All Expenses for This Month?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  This will permanently delete all expenses for {selectedMonth}/{selectedYear}.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowClearModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearAllData}
                disabled={clearing}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow"
              >
                {clearing ? 'Clearing...' : 'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
