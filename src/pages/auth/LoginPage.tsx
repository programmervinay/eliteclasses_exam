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
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4 bg-slate-50 dark:bg-slate-950 py-10">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 p-8 shadow-xl border border-slate-200/80 dark:border-slate-800">
        <div className="text-center mb-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl overflow-hidden bg-[#031426] shadow-md mb-4">
            <img
              src="/icons/logo.png?v=2"
              alt="Elite Classes Logo"
              width={48}
              height={48}
              className="h-full w-full object-cover"
            />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            Sign In to {APP_CONFIG.name}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Powered by {APP_CONFIG.creator} • Examination Portal
          </p>
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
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
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none dark:text-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <Link
                to="/reset-password"
                className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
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
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-10 py-2.5 text-sm focus:border-brand-500 focus:outline-none dark:text-white disabled:opacity-60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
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

        <div className="mt-6 text-center text-xs text-slate-500">
          New Student?{' '}
          <Link
            to="/register"
            className="font-bold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Register Student Account
          </Link>
        </div>
      </div>
    </div>
  );
};
