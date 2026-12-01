import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Mail,
  Lock,
  User,
  Key,
  Plus,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  CheckCircle,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  ExternalLink
} from 'lucide-react';

export const AuthView = () => {
  const { login, register, forgotPassword, resetPassword, error: authError, setError } = useAuth();
  
  const [tab, setTab] = useState('login'); // 'login', 'register', 'forgot', or 'reset-link'
  
  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Register form state
  const [name, setName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [createRoomName, setCreateRoomName] = useState('');
  const [roomAction, setRoomAction] = useState('create'); // 'create' (default) or 'join'
  const [joinCode, setJoinCode] = useState('');
  const [customCode, setCustomCode] = useState('');

  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [resetOTPInput, setResetOTPInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Detect ?resetToken=...&email=... in URL on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('resetToken');
      const urlEmail = params.get('email');
      if (urlToken && urlEmail) {
        setTab('reset-link');
        setResetToken(urlToken);
        setForgotEmail(urlEmail);
        setFormError('');
        setFeedbackMsg('');
        setError(null);
      }
    } catch (e) {
      console.error(e);
    }
  }, [setError]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setError(null);

    if (!loginEmail.trim() || !loginPassword) {
      setFormError('Please enter both email and password');
      return;
    }

    setSubmitting(true);
    const res = await login(loginEmail.trim(), loginPassword);
    setSubmitting(false);

    if (!res.success) {
      setFormError(res.message || 'Login failed. Please check your credentials.');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setError(null);

    if (!name.trim()) {
      setFormError('Please enter your full name');
      return;
    }
    if (!registerEmail.trim()) {
      setFormError('Please enter your email address');
      return;
    }
    if (!registerPassword || registerPassword.length < 6) {
      setFormError('Password must be at least 6 characters');
      return;
    }

    if (roomAction === 'create' && !createRoomName.trim()) {
      setFormError('Please enter your Room / Flat Name');
      return;
    }

    if (roomAction === 'join' && !joinCode.trim()) {
      setFormError('Please enter the 6-character room code to join');
      return;
    }

    setSubmitting(true);
    const res = await register({
      name: name.trim(),
      email: registerEmail.trim(),
      password: registerPassword,
      roomOption: roomAction,
      roomCode: joinCode.trim().toUpperCase(),
      roomName: createRoomName.trim(),
      customCode: customCode.trim()
    });
    setSubmitting(false);

    if (!res.success) {
      setFormError(res.message || 'Registration failed');
    }
  };

  // Forgot password submit handler: Request password reset link to email
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFeedbackMsg('');
    setError(null);

    if (!forgotEmail.trim()) {
      setFormError('Please enter your registered email');
      return;
    }

    setSubmitting(true);
    const res = await forgotPassword(forgotEmail.trim());
    setSubmitting(false);

    if (res?.success) {
      setResetToken('');
      setResetOTPInput('');
      setFeedbackMsg(
        res.message || `A 6-digit verification code has been dispatched to ${forgotEmail.trim()}.`
      );
      // Transition to set-new-password tab so user enters OTP received in their private email
      setTab('reset-link');
    } else {
      setFormError(res?.message || 'No registered account found with this email.');
    }
  };

  // Reset password submit handler: Verify reset token/OTP & apply new password
  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFeedbackMsg('');
    setError(null);

    const tokenOrOtp = resetOTPInput.trim() || resetToken.trim();
    if (!tokenOrOtp) {
      setFormError('Please enter the 6-digit verification code from your email');
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setFormError('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match');
      return;
    }

    setSubmitting(true);
    const res = await resetPassword({
      email: forgotEmail.trim(),
      token: resetToken.trim(),
      otp: resetOTPInput.trim(),
      newPassword
    });
    setSubmitting(false);

    if (res?.success) {
      // Clear URL query parameters
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (e) {}

      setTab('login');
      setLoginEmail(forgotEmail.trim());
      setFeedbackMsg('Your password has been reset successfully! Please sign in with your new password.');
      setResetToken('');
      setResetOTPInput('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setFormError(res?.message || 'Failed to reset password. The code may be incorrect or expired.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 bg-slate-100 dark:bg-slate-950 transition-colors duration-200 overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-4 sm:my-8 transition-all">
        
        {/* Banner Header */}
        <div className="bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 text-center border-b border-slate-200 dark:border-slate-800 relative">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white dark:bg-emerald-600 mx-auto flex items-center justify-center mb-3 shadow-xs">
            <Home className="w-6 h-6" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            {tab === 'login'
              ? 'Sign In to Ledger'
              : tab === 'register'
              ? 'Create Account & Room'
              : tab === 'reset-link'
              ? 'Set New Password'
              : 'Password Recovery'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1 font-medium">
            {tab === 'login'
              ? 'Access your shared flat expenses, calculate settlements, and view records.'
              : tab === 'register'
              ? 'Register your profile and create a private flat room for your roommates.'
              : tab === 'reset-link'
              ? 'Enter and confirm your new secure password.'
              : 'Enter your registered email to receive a secure password reset link.'}
          </p>

          {/* Tab Switcher (Only on login or register) */}
          {(tab === 'login' || tab === 'register') && (
            <div className="flex max-w-xs mx-auto mt-5 bg-slate-200 dark:bg-slate-950 p-1 rounded-xl border border-slate-300 dark:border-slate-800">
              <button
                onClick={() => { setTab('login'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  tab === 'login'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                onClick={() => { setTab('register'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  tab === 'register'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-5">
          
          {(formError || authError) && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5 animate-shake">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{formError || authError}</span>
            </div>
          )}

          {feedbackMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2.5 animate-fade-in">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {tab === 'login' && (
            /* ================= LOGIN FORM ================= */
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="email"
                    placeholder="e.g. name@example.com"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('forgot');
                      setForgotEmail(loginEmail || '');
                      setFormError('');
                      setFeedbackMsg('');
                      setError(null);
                    }}
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>{submitting ? 'Signing in...' : 'Sign In to Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-3 text-center">
                <span className="text-xs text-slate-500 dark:text-slate-400">Don't have an account yet? </span>
                <button
                  type="button"
                  onClick={() => { setTab('register'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 cursor-pointer"
                >
                  Register here
                </button>
              </div>
            </form>
          )}

          {tab === 'register' && (
            /* ================= REGISTER FORM ================= */
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="email"
                    placeholder="e.g. name@example.com"
                    autoComplete="username"
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Password (min 6 characters) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a strong password"
                    autoComplete="new-password"
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Room Choice: Create Room or Join Existing Room */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-2">
                  Flat / Room Setup *
                </label>

                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => setRoomAction('create')}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                      roomAction === 'create'
                        ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span>Create New Room</span>
                    <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">(You become Admin)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRoomAction('join')}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                      roomAction === 'join'
                        ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 shadow-xs'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <span>Join With Code</span>
                    <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">(Needs Admin Approval)</span>
                  </button>
                </div>

                {roomAction === 'create' ? (
                  <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Room / Flat Name *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Skyline Residency 302"
                        value={createRoomName}
                        onChange={(e) => setCreateRoomName(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-medium outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Custom Room Code (Optional, min 4 chars)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. SKY302 (leave blank to auto-generate)"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                        maxLength={10}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Enter Room Code *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. AYSX9D"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      required
                      maxLength={10}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-center tracking-widest text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Ask your flatmate/room admin for their 6-character room code. Once submitted, the room admin will approve your request.
                    </p>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
              >
                <span>{submitting ? 'Registering...' : 'Register Account & Room'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <span className="text-xs text-slate-500 dark:text-slate-400">Already have an account? </span>
                <button
                  type="button"
                  onClick={() => { setTab('login'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 cursor-pointer"
                >
                  Sign in here
                </button>
              </div>
            </form>
          )}

          {tab === 'forgot' && (
            /* ================= FORGOT PASSWORD (EMAIL RESET LINK) ================= */
            <div className="space-y-4">
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                    Enter Your Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                    <input
                      type="email"
                      placeholder="e.g. user@example.com"
                      autoComplete="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    We will send a cryptographically secure password reset link to your email if an account exists.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-3"
                >
                  <Mail className="w-4 h-4" />
                  <span>{submitting ? 'Sending Verification Code...' : 'Send Verification Code to Email'}</span>
                </button>

                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => { setTab('login'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'reset-link' && (
            /* ================= SET NEW PASSWORD VIA SECURE LINK OR OTP ================= */
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                <span>Resetting password for: <strong className="text-slate-900 dark:text-white">{forgotEmail}</strong></span>
              </div>

              {/* Informational Guidance */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                  <Mail className="w-4 h-4 text-emerald-500" />
                  <span>Check Your Inbox</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  A 6-digit verification code has been dispatched to <strong>{forgotEmail}</strong>. Enter the code below along with your new password to complete verification.
                </p>
              </div>

              {/* OTP or Token verification field */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  6-Digit Verification Code (Sent to Email) *
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="e.g. 569239"
                    autoComplete="one-time-code"
                    value={resetOTPInput || resetToken}
                    onChange={(e) => {
                      setResetOTPInput(e.target.value);
                      setResetToken(e.target.value);
                    }}
                    required
                    maxLength={64}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-sm font-bold tracking-widest outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 placeholder:tracking-normal"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  New Password (min 6 characters) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter new secure password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-700 dark:text-slate-300 mb-1.5">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={6}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium outline-none focus:ring-2 focus:ring-emerald-500 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm shadow-xl shadow-emerald-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <CheckCircle className="w-4 h-4" />
                <span>{submitting ? 'Updating Password...' : 'Save New Password & Sign In'}</span>
              </button>

              <div className="pt-2 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => { setTab('forgot'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                  className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-semibold cursor-pointer"
                >
                  Resend / Change Email
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('login'); setFormError(''); setFeedbackMsg(''); setError(null); }}
                  className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 font-bold cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

        </div>

        {/* Security & Isolation Guarantee */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-center gap-2 text-slate-800 dark:text-slate-200 font-bold text-xs">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Encrypted Room Isolation Architecture</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] text-slate-500 dark:text-slate-400 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span><strong>Encrypted:</strong> Salted bcrypt hashes</span>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
              <span><strong>Isolated:</strong> Private tenant database scope</span>
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0"></span>
              <span><strong>Admin Controlled:</strong> Invitation approvals</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
