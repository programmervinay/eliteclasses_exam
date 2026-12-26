import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: string;
  color?: 'brand' | 'emerald' | 'amber' | 'purple' | 'rose';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  color = 'brand',
}) => {
  const colorMap = {
    brand:
      'bg-[#EFF4FF] text-[#006399] dark:bg-[#1B2B3F] dark:text-[#94CCFF]',
    emerald:
      'bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300',
    amber:
      'bg-[#FEF3C7] text-[#78350F] dark:bg-amber-950/70 dark:text-amber-300',
    purple:
      'bg-[#FEDAD6] text-[#59413E] dark:bg-[#59413E]/60 dark:text-[#E1BFBB]',
    rose:
      'bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A]/50 dark:text-[#FFB4AC]',
  };

  return (
    <article className="h-full rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-2 transition-colors hover:border-[#006399]/50 dark:hover:border-[#94CCFF]/40">
      <header className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
          {title}
        </span>
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${colorMap[color]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </header>

      <div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums text-[#0B1C30] dark:text-[#D3E4FE]">
            {value}
          </span>
          {trend && (
            <span className="text-xs font-semibold text-[#15803D] dark:text-emerald-400">
              {trend}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-xs text-[#59413E]/85 dark:text-[#D3E4FE]/65">
            {subtitle}
          </p>
        )}
      </div>
    </article>
  );
};
