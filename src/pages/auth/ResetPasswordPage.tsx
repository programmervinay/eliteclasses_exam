import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  KeyRound,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { APP_CONFIG } from '../../lib/supabase';

const OTP_RESEND_COOLDOWN_SECONDS = 60;

const parseUrlAuthError = (): string | null => {
  if (typeof window === 'undefined') return null;
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const searchParams = new URLSearchParams(window.location.search);

  const errorDesc =
    hashParams.get('error_description') ||
    searchParams.get('error_description') ||
    hashParams.get('error') ||
    searchParams.get('error');

  if (!errorDesc) return null;
  return decodeURIComponent(errorDesc.replace(/\+/g, ' '));
};

const hasTokenInUrl = (): boolean => {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  return (
    (hash.includes('access_token=') && hash.includes('type=recovery')) ||
    search.includes('code=') ||
    search.includes('type=recovery')
  );
};

export const ResetPasswordPage: React.FC = () => {
  const {
    user,
    session,
    loading: authLoading,
    isAdmin,
    isPasswordRecovery,
    resetPassword,
    verifyRecoveryOtp,
    updatePassword,
    clearPasswordRecovery,
  } = useAuth();
  const navigate = useNavigate();

  // Step 1: Request OTP email state
  const [email, setEmail] = useState('');
  const [requestLoading, setRequestLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  // Step 2: Verify 6-digit OTP state
  const [otp, setOtp] = useState('');
  const [verifyOtpLoading, setVerifyOtpLoading] = useState(false);
  const [isOtpVerified, setIsOtpVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  // Step 3: Set new password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  // Shared UI & error state
  const [errorMsg, setErrorMsg] = useState<string | null>(() => parseUrlAuthError());
  const [forceRequestMode, setForceRequestMode] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState<boolean>(() => hasTokenInUrl());

  // Wait briefly if URL contains ?code= or #access_token while Supabase finishes exchanging token
  useEffect(() => {
    if (!verifyingLink) return;
    if (session && (isPasswordRecovery || !authLoading)) {
      setVerifyingLink(false);
      return;
    }
    const timer = setTimeout(() => {
      setVerifyingLink(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [verifyingLink, session, isPasswordRecovery, authLoading]);

  // Cooldown timer for resending OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Show the Update New Password form whenever OTP is verified OR a valid recovery link session is active
  const isUpdatePasswordMode =
    !forceRequestMode &&
    !passwordUpdated &&
    (isOtpVerified || Boolean(session && (isPasswordRecovery || hasTokenInUrl())));

  const currentStep = passwordUpdated ? 3 : isUpdatePasswordMode ? 3 : otpSent ? 2 : 1;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) {
      setErrorMsg('Please enter your registered email address.');
      return;
    }

    setErrorMsg(null);
    setResendNotice(null);
    setRequestLoading(true);

    const { error } = await resetPassword(cleanedEmail);
    setRequestLoading(false);

    if (error) {
      setErrorMsg(error.message || 'Failed to send verification OTP. Please try again.');
    } else {
      setForceRequestMode(false);
      setOtp('');
      setOtpSent(true);
      setResendCooldown(OTP_RESEND_COOLDOWN_SECONDS);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || requestLoading) return;
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) return;

    setErrorMsg(null);
    setResendNotice(null);
    setRequestLoading(true);

    const { error } = await resetPassword(cleanedEmail);
    setRequestLoading(false);

    if (error) {
      setErrorMsg(error.message || 'Could not resend OTP. Please wait a moment and try again.');
    } else {
      setOtp('');
      setResendCooldown(OTP_RESEND_COOLDOWN_SECONDS);
      setResendNotice('A new 6-digit OTP has been sent to your email.');
    }
  };

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 6);
    setOtp(digitsOnly);
    if (errorMsg) setErrorMsg(null);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResendNotice(null);

    if (otp.length !== 6) {
      setErrorMsg('Please enter the complete 6-digit OTP sent to your email.');
      return;
    }

    setVerifyOtpLoading(true);
    const { error } = await verifyRecoveryOtp(email, otp);
    setVerifyOtpLoading(false);

    if (error) {
      setErrorMsg(
        error.message?.toLowerCase().includes('expired') ||
          error.message?.toLowerCase().includes('invalid')
          ? 'Invalid or expired OTP. Please check the code or tap Resend OTP.'
          : error.message || 'Failed to verify OTP. Please try again.'
      );
    } else {
      setForceRequestMode(false);
      setIsOtpVerified(true);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please enter the same password twice.');
      return;
    }

    setUpdateLoading(true);
    const { error } = await updatePassword(newPassword);
    setUpdateLoading(false);

    if (error) {
      setErrorMsg(error.message || 'Could not update password. Your verification may have expired.');
    } else {
      setPasswordUpdated(true);
      setIsOtpVerified(false);
      if (window.location.hash || window.location.search) {
        window.history.replaceState(null, '', '/reset-password');
      }
    }
  };

  const handleSwitchToRequest = () => {
    clearPasswordRecovery();
    setForceRequestMode(true);
    setIsOtpVerified(false);
    setErrorMsg(null);
    setResendNotice(null);
    setOtpSent(false);
    setOtp('');
    if (window.location.hash || window.location.search) {
      window.history.replaceState(null, '', '/reset-password');
    }
  };

  if (verifyingLink || (authLoading && isPasswordRecovery && !isOtpVerified)) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4 bg-[#F8F9FF] dark:bg-[#031427]">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0B1C30] p-8 shadow-xl border border-[#E1BFBB]/70 dark:border-[#26364A] text-center">
          <Loader2 className="mx-auto h-10 w-10 text-[#760009] dark:text-[#94CCFF] animate-spin mb-3" />
          <h2 className="text-lg font-extrabold text-[#0B1C30] dark:text-white">
            Verifying Recovery Link...
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Please wait while we verify your password reset session.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-80 w-[560px] rounded-full bg-gradient-to-r from-[#760009]/20 via-[#006399]/18 to-[#D97706]/12 blur-3xl dark:from-[#991B1B]/35 dark:via-[#006399]/28 dark:to-[#B45309]/18"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl glass-surface-elevated p-6 sm:p-8">
        {/* Header */}
        <div className="text-center mb-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#760009]/10 dark:bg-[#94CCFF]/15 text-[#760009] dark:text-[#94CCFF] mb-3 border border-[#760009]/15 dark:border-[#94CCFF]/20">
            {passwordUpdated ? (
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            ) : isUpdatePasswordMode ? (
              <KeyRound className="h-6 w-6" />
            ) : otpSent ? (
              <ShieldCheck className="h-6 w-6 text-[#006399] dark:text-[#94CCFF]" />
            ) : (
              <Mail className="h-6 w-6" />
            )}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0B1C30] dark:text-white">
            {passwordUpdated
              ? 'Password Updated!'
              : isUpdatePasswordMode
              ? 'Create New Password'
              : otpSent
              ? 'Verify Email OTP'
              : 'Reset Password'}
          </h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {passwordUpdated
              ? `Your ${APP_CONFIG.name} account password has been changed.`
              : isUpdatePasswordMode
              ? 'Enter a strong new password for your account below.'
              : otpSent
              ? 'Enter the 6-digit code sent to your registered email.'
              : 'Enter your registered email to receive a 6-digit OTP.'}
          </p>
        </div>

        {/* Progress Stepper (hidden after completion) */}
        {!passwordUpdated && (
          <div className="mb-6 flex items-center justify-between gap-2 px-1">
            {[
              { step: 1, label: 'Email' },
              { step: 2, label: 'OTP Code' },
              { step: 3, label: 'Password' },
            ].map((item, idx) => {
              const isActive = currentStep === item.step;
              const isDone = currentStep > item.step;
              return (
                <React.Fragment key={item.step}>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold font-mono tabular-nums transition-colors ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : isActive
                          ? 'bg-[#760009] text-white dark:bg-[#94CCFF] dark:text-[#031427]'
                          : 'bg-slate-200 text-slate-500 dark:bg-[#102034] dark:text-slate-400'
                      }`}
                    >
                      {isDone ? '✓' : item.step}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        isActive
                          ? 'text-[#0B1C30] dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  {idx < 2 && (
                    <div
                      className={`h-[2px] flex-1 rounded-full transition-colors ${
                        currentStep > item.step
                          ? 'bg-emerald-500'
                          : 'bg-slate-200 dark:bg-[#26364A]'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}

        {/* Completed Screen */}
        {passwordUpdated ? (
          <div className="text-center py-2 space-y-4">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-4 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
              Your new password is active. You are signed in and ready to continue.
            </div>
            <button
              type="button"
              onClick={() => navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#760009] hover:bg-[#5C0007] py-3 text-sm font-bold text-white shadow-md shadow-[#760009]/20 transition-all"
            >
              <span>Continue to {isAdmin ? 'Admin Portal' : 'Student Dashboard'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : isUpdatePasswordMode ? (
          /* Step 3: Set New Password Form */
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            {(user?.email || email) && (
              <div className="rounded-xl bg-[#006399]/10 dark:bg-[#94CCFF]/10 border border-[#006399]/20 dark:border-[#94CCFF]/20 px-3.5 py-2.5 text-xs text-[#006399] dark:text-[#94CCFF] flex items-center justify-between gap-2">
                <span className="truncate">
                  Account: <strong className="font-semibold">{user?.email || email}</strong>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                  Verified
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0B1C30] dark:text-slate-200 mb-1.5">
                New Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-10 py-2.5 text-sm text-[#0B1C30] dark:text-white focus:border-[#006399] dark:focus:border-[#94CCFF] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0B1C30] dark:text-slate-200 mb-1.5">
                Confirm New Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-10 py-2.5 text-sm text-[#0B1C30] dark:text-white focus:border-[#006399] dark:focus:border-[#94CCFF] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  Passwords do not match yet.
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={updateLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#760009] hover:bg-[#5C0007] py-3 text-sm font-bold text-white shadow-md shadow-[#760009]/20 transition-all disabled:opacity-50"
            >
              {updateLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <span>Update Password</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={handleSwitchToRequest}
                className="text-xs font-semibold text-slate-500 hover:text-[#0B1C30] dark:text-slate-400 dark:hover:text-white"
              >
                Need a different OTP?
              </button>
            </div>
          </form>
        ) : otpSent ? (
          /* Step 2: Enter 6-Digit Email OTP */
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-[#006399]/10 dark:bg-[#94CCFF]/10 border border-[#006399]/20 dark:border-[#94CCFF]/20 px-3.5 py-2.5 text-xs text-[#0B1C30] dark:text-slate-200 leading-relaxed">
              We sent a 6-digit code to{' '}
              <strong className="font-semibold text-[#006399] dark:text-[#94CCFF] break-all">
                {email.trim().toLowerCase()}
              </strong>
              . Check your Spam folder if it doesn&apos;t appear within a minute.
            </div>

            {resendNotice && (
              <div className="flex items-start gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{resendNotice}</span>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="otp-input"
                className="block text-xs font-semibold text-[#0B1C30] dark:text-slate-200 mb-1.5 text-center"
              >
                Enter 6-Digit OTP Code
              </label>
              <input
                id="otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={handleOtpChange}
                className="w-full rounded-xl border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] px-4 py-3 text-center text-2xl font-bold font-mono tabular-nums tracking-[0.45em] text-[#0B1C30] dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:border-[#006399] dark:focus:border-[#94CCFF] focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={verifyOtpLoading || otp.length !== 6}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#760009] hover:bg-[#5C0007] py-3 text-sm font-bold text-white shadow-md shadow-[#760009]/20 transition-all disabled:opacity-50"
            >
              {verifyOtpLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying OTP...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify OTP</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtp('');
                  setErrorMsg(null);
                  setResendNotice(null);
                }}
                className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-[#0B1C30] dark:text-slate-400 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Change Email</span>
              </button>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || requestLoading}
                className="inline-flex items-center gap-1.5 font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline disabled:opacity-50 disabled:no-underline"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${requestLoading ? 'animate-spin' : ''}`} />
                <span className="font-mono tabular-nums">
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          /* Step 1: Request Password Reset OTP Form */
          <form onSubmit={handleRequestOtp} className="space-y-4">
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-[#0B1C30] dark:text-slate-200 mb-1.5"
              >
                Your Registered Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E1BFBB] dark:border-[#26364A] bg-[#F8F9FF] dark:bg-[#102034] pl-10 pr-3.5 py-2.5 text-sm text-[#0B1C30] dark:text-white focus:border-[#006399] dark:focus:border-[#94CCFF] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={requestLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#760009] hover:bg-[#5C0007] py-3 text-sm font-bold text-white shadow-md shadow-[#760009]/20 transition-all disabled:opacity-50"
            >
              {requestLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send 6-Digit OTP</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex flex-col items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!email.trim()) {
                    setErrorMsg('Enter your registered email first, then tap this to enter your OTP.');
                    return;
                  }
                  setErrorMsg(null);
                  setOtpSent(true);
                }}
                className="text-xs font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline"
              >
                Already have a 6-digit OTP?
              </button>

              <Link
                to="/login"
                onClick={clearPasswordRecovery}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0B1C30] dark:text-slate-400 dark:hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Login</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
