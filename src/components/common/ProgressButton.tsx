import React from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';

interface ProgressButtonProps {
  type?: 'submit' | 'button';
  loading: boolean;
  progress: number; // 0 to 100
  stageLabel: string;
  idleLabel: string;
  done?: boolean;
  doneLabel?: string;
  disabled?: boolean;
  variant?: 'crimson' | 'purple';
  onClick?: () => void;
  className?: string;
}

export const ProgressButton: React.FC<ProgressButtonProps> = ({
  type = 'submit',
  loading,
  progress,
  stageLabel,
  idleLabel,
  done = false,
  doneLabel = 'Done!',
  disabled = false,
  variant = 'crimson',
  onClick,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const isActive = loading || done;

  const baseBg =
    variant === 'purple'
      ? 'bg-purple-700 hover:bg-purple-800 shadow-purple-700/25'
      : 'bg-[#760009] hover:bg-[#991B1B] shadow-[#760009]/25';

  const trackBg =
    variant === 'purple'
      ? 'bg-purple-950/90 border border-purple-400/30'
      : 'bg-[#3D0005]/95 border border-[#FFB4AC]/25';

  const fillBg = done
    ? 'bg-gradient-to-r from-[#15803D] to-[#22C55E]'
    : variant === 'purple'
    ? 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-indigo-500'
    : 'bg-gradient-to-r from-[#991B1B] via-[#C81E2B] to-[#006399]';

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading || done}
      aria-busy={loading}
      className={`relative w-full h-12 overflow-hidden rounded-xl text-sm font-bold text-white shadow-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#006399] dark:focus:ring-offset-[#0B1C30] ${
        isActive ? `${trackBg} cursor-wait` : `${baseBg} active:scale-[0.99]`
      } ${disabled && !isActive ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {/* Top specular inner highlight for layered glass depth */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/45 to-transparent z-20"
      />

      {/* Animated live progress fill */}
      {isActive && (
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 transition-[width] duration-300 ease-out ${fillBg}`}
          style={{ width: `${done ? 100 : Math.max(8, clamped)}%` }}
        >
          {!done && <div className="absolute inset-0 btn-progress-shimmer" />}
        </div>
      )}

      {/* Foreground content */}
      <span className="relative z-10 flex h-full w-full items-center justify-between px-4">
        {done ? (
          <span className="mx-auto inline-flex items-center gap-2">
            <Check className="h-4 w-4 stroke-[3]" />
            <span>{doneLabel}</span>
          </span>
        ) : loading ? (
          <>
            <span className="inline-flex items-center gap-2 min-w-0">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span className="truncate text-xs sm:text-[13px] font-semibold">
                {stageLabel}
              </span>
            </span>
            <span className="font-mono text-xs font-bold tabular-nums text-white/95 shrink-0 ml-2">
              {clamped}%
            </span>
          </>
        ) : (
          <span className="mx-auto inline-flex items-center gap-2">
            <span>{idleLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </span>
        )}
      </span>
    </button>
  );
};
