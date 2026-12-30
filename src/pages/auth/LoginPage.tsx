import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { APP_CONFIG } from '../../lib/supabase';
import { ProgressButton } from '../../components/common/ProgressButton';

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageLabel, setStageLabel] = useState('Verifying credentials...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const timerRef = useRef<number[]>([]);

  const { login, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || (isAdmin ? '/admin' : '/dashboard');

  const clearTimers = () => {
    timerRef.current.forEach((id) => window.clearTimeout(id));
    timerRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearTimers();
    setErrorMsg(null);
    setDone(false);
    setLoading(true);
    setProgress(18);
    setStageLabel('Connecting securely...');

    timerRef.current.push(
      window.setTimeout(() => {
        setProgress(48);
        setStageLabel('Verifying credentials...');
      }, 280),
      window.setTimeout(() => {
        setProgress(78);
        setStageLabel('Loading your portal...');
      }, 750)
    );

    const { error } = await login(email.trim().toLowerCase(), password);
    clearTimers();

    if (error) {
      setLoading(false);
      setProgress(0);
      setErrorMsg(error.message || 'Invalid email or password. Please try again.');
      return;
    }

    setProgress(100);
    setStageLabel('Signed in!');
    setLoading(false);
    setDone(true);

    timerRef.current.push(
      window.setTimeout(() => {
        if (email.trim().toLowerCase() === 'gitwala.vinay@gmail.com') {
          navigate('/admin');
        } else {
          navigate(from || '/dashboard');
        }
      }, 280)
    );
  };

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12 overflow-hidden">
      {/* Focused ambient light halo behind glass auth card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 h-80 w-[560px] rounded-full bg-gradient-to-r from-[#760009]/20 via-[#006399]/18 to-[#D97706]/14 blur-3xl dark:from-[#991B1B]/35 dark:via-[#006399]/30 dark:to-[#B45309]/20"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl glass-surface-elevated p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl overflow-hidden bg-[#031426] border border-white/60 dark:border-white/15 shadow-lg shadow-[#031426]/20 mb-4">
            <img
              src="/icons/logo.png?v=2"
              alt="Elite Classes Logo"
              width={56}
              height={56}
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="font-headline text-2xl font-extrabold tracking-tight text-[#0B1C30] dark:text-white">
            Sign In to {APP_CONFIG.name}
          </h2>
          <p className="mt-1 text-xs text-[#59413E] dark:text-[#D3E4FE]/75">
            Powered by {APP_CONFIG.creator} • Examination Portal
          </p>
        </div>

        {errorMsg && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-[#FFDAD6]/85 dark:bg-[#93000A]/45 p-3 text-xs font-medium text-[#93000A] dark:text-[#FFDAD6] border border-[#BA1A1A]/30 backdrop-blur-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                disabled={loading || done}
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl glass-input pl-10 pr-3.5 py-2.5 text-sm disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE]">
                Password
              </label>
              <Link
                to="/reset-password"
                className="text-xs font-semibold text-[#760009] dark:text-[#FFB4AC] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                disabled={loading || done}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl glass-input pl-10 pr-10 py-2.5 text-sm disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-[#0B1C30] dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <ProgressButton
              loading={loading}
              done={done}
              progress={progress}
              stageLabel={stageLabel}
              doneLabel="Signed In — Opening Portal"
              idleLabel="Sign In"
              variant="crimson"
            />
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-[#E1BFBB]/45 dark:border-white/[0.08] text-center text-xs text-[#59413E] dark:text-[#D3E4FE]/75">
          New Student?{' '}
          <Link
            to="/register"
            className="font-bold text-[#006399] dark:text-[#94CCFF] hover:underline"
          >
            Register Student Account
          </Link>
        </div>
      </div>
    </div>
  );
};
