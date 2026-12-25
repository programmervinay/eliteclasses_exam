import React from 'react';

interface SkeletonBlockProps {
  className?: string;
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
  />
);

export const DashboardSkeleton: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
    {/* Welcome Banner Skeleton */}
    <SkeletonBlock className="h-44 w-full rounded-3xl" />

    {/* XP Spotlight Skeleton */}
    <SkeletonBlock className="h-24 w-full rounded-3xl" />

    {/* KPI Grid Skeleton */}
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-3.5 w-20" />
            <SkeletonBlock className="h-8 w-8 rounded-xl" />
          </div>
          <SkeletonBlock className="h-8 w-16" />
          <SkeletonBlock className="h-3 w-24" />
        </div>
      ))}
    </div>

    {/* Filter Bar Skeleton */}
    <div className="flex flex-col sm:flex-row gap-3 justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
      <SkeletonBlock className="h-11 w-full sm:w-96 rounded-2xl" />
      <SkeletonBlock className="h-10 w-full sm:w-48 rounded-xl" />
    </div>

    {/* Cards Grid Skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 min-h-[260px]"
        >
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-6 w-20 rounded-lg" />
            <SkeletonBlock className="h-5 w-24 rounded-full" />
          </div>
          <SkeletonBlock className="h-5 w-3/4" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-2/3" />
          <div className="pt-4">
            <SkeletonBlock className="h-10 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const TableRowsSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6,
}) => (
  <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
    <div className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 flex gap-4">
      {Array.from({ length: cols }).map((_, idx) => (
        <SkeletonBlock key={idx} className="h-3.5 flex-1" />
      ))}
    </div>
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="p-4 flex items-center gap-4">
          {Array.from({ length: cols }).map((_, cIdx) => (
            <SkeletonBlock
              key={cIdx}
              className={`h-4 flex-1 ${cIdx === 0 ? 'max-w-[180px]' : ''}`}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
);

export const AdminOverviewSkeleton: React.FC = () => (
  <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <SkeletonBlock className="h-7 w-56" />
        <SkeletonBlock className="h-3.5 w-72" />
      </div>
      <div className="flex gap-2">
        <SkeletonBlock className="h-10 w-36 rounded-2xl" />
        <SkeletonBlock className="h-10 w-36 rounded-2xl" />
      </div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <SkeletonBlock key={i} className="h-32 w-full rounded-3xl" />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <TableRowsSkeleton rows={4} cols={4} />
      <TableRowsSkeleton rows={4} cols={4} />
    </div>
  </div>
);

export const LeaderboardSkeleton: React.FC = () => (
  <div className="space-y-8">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
      <SkeletonBlock className="h-44 rounded-3xl order-2 md:order-1" />
      <SkeletonBlock className="h-52 rounded-3xl order-1 md:order-2" />
      <SkeletonBlock className="h-44 rounded-3xl order-3" />
    </div>
    <TableRowsSkeleton rows={6} cols={5} />
  </div>
);

export const QuestionListSkeleton: React.FC = () => (
  <div className="space-y-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
      >
        <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-7 w-7 rounded-xl" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
          <SkeletonBlock className="h-6 w-16 rounded-lg" />
        </div>
        <SkeletonBlock className="h-5 w-4/5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <SkeletonBlock className="h-12 rounded-2xl" />
          <SkeletonBlock className="h-12 rounded-2xl" />
          <SkeletonBlock className="h-12 rounded-2xl" />
          <SkeletonBlock className="h-12 rounded-2xl" />
        </div>
      </div>
    ))}
  </div>
);

export const AnalyticsSkeleton: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
    <SkeletonBlock className="h-28 w-full rounded-3xl" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <SkeletonBlock key={i} className="h-28 rounded-3xl" />
      ))}
    </div>
    <SkeletonBlock className="h-56 w-full rounded-3xl" />
    <TableRowsSkeleton rows={5} cols={5} />
  </div>
);

export const CardDetailSkeleton: React.FC = () => (
  <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10">
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xl space-y-6">
      <div className="flex flex-col items-center space-y-3">
        <SkeletonBlock className="h-20 w-20 rounded-3xl" />
        <SkeletonBlock className="h-6 w-40 rounded-full" />
        <SkeletonBlock className="h-8 w-3/4" />
      </div>
      <SkeletonBlock className="h-36 max-w-md mx-auto rounded-3xl" />
      <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
        <SkeletonBlock className="h-20 rounded-2xl" />
        <SkeletonBlock className="h-20 rounded-2xl" />
        <SkeletonBlock className="h-20 rounded-2xl" />
      </div>
    </div>
  </div>
);
