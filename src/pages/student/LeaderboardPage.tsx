import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Trophy, 
  Zap, 
  Crown, 
  Medal, 
  Award, 
  GraduationCap, 
  ChevronRight, 
  Flame, 
  Sparkles,
  School,
  ArrowLeft,
  Search,
  X
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { LeaderboardSkeleton } from '../../components/common/SkeletonLoaders';
import { UserAvatar } from '../../components/common/UserAvatar';
import { useDebounce } from '../../hooks/useDebounce';
import { cleanupFinishedDailyQuestsForStudent } from '../../utils/xp';
import { sanitizeClassFilter, sanitizeSearchInput } from '../../utils/security';
import type { Profile, StudentClass } from '../../types/database';

export const getStudentLevel = (xp: number) => {
  if (xp < 0) return { title: 'Needs Recovery', badge: 'bg-red-500/10 text-red-500 border-red-500/20', nextAt: 0 };
  if (xp >= 1500) return { title: 'Grandmaster', badge: 'bg-rose-500/10 text-rose-500 border-rose-500/20', nextAt: 2500 };
  if (xp >= 1000) return { title: 'Master', badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20', nextAt: 1500 };
  if (xp >= 600) return { title: 'Scholar', badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20', nextAt: 1000 };
  if (xp >= 300) return { title: 'Achiever', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', nextAt: 600 };
  if (xp >= 100) return { title: 'Explorer', badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20', nextAt: 300 };
  return { title: 'Novice', badge: 'bg-slate-500/10 text-slate-400 border-slate-500/20', nextAt: 100 };
};

export const LeaderboardPage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [students, setStudents] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      try {
        if (user) {
          cleanupFinishedDailyQuestsForStudent().catch(() => {});
          refreshProfile().catch(() => {});
        }

        // 1. Try Redis-cached leaderboard endpoint first
        const safeClass = sanitizeClassFilter(selectedClass, 'all');
        let loadedFromCache = false;
        try {
          const cacheRes = await fetch(`/api/cache/leaderboard?class=${encodeURIComponent(safeClass)}`);
          if (cacheRes.ok) {
            const payload = await cacheRes.json();
            if (Array.isArray(payload?.students)) {
              setStudents(payload.students as Profile[]);
              loadedFromCache = true;
            }
          }
        } catch {
          // Fallback to direct Supabase query below
        }

        if (!loadedFromCache) {
          let query = supabase
            .from('profiles')
            .select('id, full_name, class, school_name, xp_points, role, is_blocked, avatar_url')
            .eq('role', 'student')
            .order('xp_points', { ascending: false });

          if (safeClass !== 'all') {
            query = query.eq('class', safeClass);
          }

          const { data, error } = await query;
          if (error) throw error;
          const active = ((data as Profile[]) || []).filter(
            (s) => !s.is_blocked && !s.full_name?.startsWith('[FRAUD DELETED]')
          );
          setStudents(active);
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, [selectedClass, user]);

  const classStudents = students.filter((s) => {
    if (selectedClass !== 'all' && s.class !== selectedClass) return false;
    return true;
  });

  const safeSearch = sanitizeSearchInput(debouncedSearch).toLowerCase();
  const filteredStudents = classStudents.filter((s) => {
    if (!safeSearch) return true;
    return (
      s.full_name?.toLowerCase().includes(safeSearch) ||
      s.school_name?.toLowerCase().includes(safeSearch)
    );
  });

  const currentUserIndex = classStudents.findIndex((s) => s.id === user?.id);
  const userRank = currentUserIndex !== -1 ? currentUserIndex + 1 : null;
  const userXp = profile?.xp_points || 0;
  const userLevel = getStudentLevel(userXp);

  const top1 = classStudents[0];
  const top2 = classStudents[1];
  const top3 = classStudents[2];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      
      {/* Top Navigation & Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/20">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>Student XP Leaderboard</span>
                <span className="flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 font-bold border border-amber-200 dark:border-amber-800">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  Live Rank
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Compete across all classes, complete quizzes, and score higher marks to climb to #1!
              </p>
            </div>
          </div>
        </div>

        {/* User Quick Rank Pill */}
        {userRank && (
          <div className="inline-flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg shadow-brand-500/20">
            <div className="text-center px-2">
              <span className="text-[10px] uppercase font-bold text-brand-200 block">Your Rank</span>
              <span className="text-xl font-black">#{userRank}</span>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div className="pr-2">
              <span className="text-[10px] uppercase font-bold text-brand-200 block">Total XP</span>
              <span className="text-base font-black flex items-center gap-1 text-yellow-300">
                <Zap className="h-4 w-4 fill-current" />
                {userXp} XP
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Class Filter Tabs & Debounced Student Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0">
          <button
            type="button"
            onClick={() => setSelectedClass('all')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedClass === 'all'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            All Classes
          </button>
          {(['10th', '9th', '8th', '7th', '6th', '5th', '4th'] as StudentClass[]).map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedClass === cls
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              Class {cls}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64 shrink-0">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Find student or school..."
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-8 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-brand-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LeaderboardSkeleton />
      ) : (
        <>
          {/* Top 3 Podium (Zero layout shift: fixed heights without transform overflow) */}
          {classStudents.length >= 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 items-end">
              
              {/* #2 Rank (Silver) */}
              {top2 && (
                <div className="order-2 md:order-1 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] p-6 text-center shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-slate-400" />
                  <div className="mx-auto mb-3 relative inline-block">
                    <UserAvatar name={top2.full_name} avatarUrl={top2.avatar_url} size="lg" className="ring-2 ring-slate-300 dark:ring-slate-600" />
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-700 text-[11px] font-bold shadow">2</span>
                  </div>
                  <h3 className="font-bold text-[#0B1C30] dark:text-[#D3E4FE] text-base">
                    {top2.full_name}
                    {top2.id === user?.id && <span className="text-[10px] ml-1.5 px-2 py-0.5 rounded bg-[#760009] text-white font-bold">YOU</span>}
                  </h3>
                  <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70 block mt-0.5">
                    Class {top2.class} {top2.school_name ? `· ${top2.school_name}` : ''}
                  </span>
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EFF4FF] dark:bg-[#1B2B3F] text-[#0B1C30] dark:text-[#D3E4FE] font-mono font-bold tabular-nums text-sm">
                    <Zap className="h-3.5 w-3.5 fill-slate-400 text-slate-400" />
                    <span>{top2.xp_points || 0} XP</span>
                  </div>
                </div>
              )}

              {/* #1 Rank (Gold Champion) */}
              {top1 && (
                <div className="order-1 md:order-2 rounded-xl bg-white dark:bg-[#102034] border-2 border-amber-400/80 dark:border-amber-500/50 p-7 text-center shadow-md relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500" />
                  <div className="mx-auto mb-1 flex h-6 items-center justify-center">
                    <Crown className="h-5 w-5 text-amber-500 fill-amber-400" />
                  </div>
                  <div className="mx-auto mb-3 relative inline-block">
                    <UserAvatar name={top1.full_name} avatarUrl={top1.avatar_url} size="lg" className="h-16 w-16 ring-2 ring-amber-400" />
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-slate-950 text-[11px] font-black shadow">1</span>
                  </div>
                  <h3 className="font-bold text-[#0B1C30] dark:text-[#D3E4FE] text-lg">
                    {top1.full_name}
                    {top1.id === user?.id && <span className="text-[10px] ml-1.5 px-2 py-0.5 rounded bg-[#760009] text-white font-bold">YOU</span>}
                  </h3>
                  <span className="text-xs text-[#B45309] dark:text-amber-400 font-semibold block mt-0.5">
                    Leader · Class {top1.class}
                  </span>
                  <div className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#FEF3C7] text-[#78350F] dark:bg-amber-950/70 dark:text-amber-300 font-mono font-bold tabular-nums text-base">
                    <Zap className="h-4 w-4 fill-current" />
                    <span>{top1.xp_points || 0} XP</span>
                  </div>
                </div>
              )}

              {/* #3 Rank (Bronze) */}
              {top3 && (
                <div className="order-3 md:order-3 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] p-6 text-center shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-amber-700" />
                  <div className="mx-auto mb-3 relative inline-block">
                    <UserAvatar name={top3.full_name} avatarUrl={top3.avatar_url} size="lg" className="ring-2 ring-amber-700/40" />
                    <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-700 text-white text-[11px] font-bold shadow">3</span>
                  </div>
                  <h3 className="font-bold text-[#0B1C30] dark:text-[#D3E4FE] text-base">
                    {top3.full_name}
                    {top3.id === user?.id && <span className="text-[10px] ml-1.5 px-2 py-0.5 rounded bg-[#760009] text-white font-bold">YOU</span>}
                  </h3>
                  <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70 block mt-0.5">
                    Class {top3.class} {top3.school_name ? `· ${top3.school_name}` : ''}
                  </span>
                  <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FEF3C7]/60 dark:bg-amber-950/50 text-[#78350F] dark:text-amber-300 font-mono font-bold tabular-nums text-sm">
                    <Zap className="h-3.5 w-3.5 fill-amber-600 text-amber-600" />
                    <span>{top3.xp_points || 0} XP</span>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Full Leaderboard Table */}
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden mb-8">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                  Full Rankings ({filteredStudents.length} Students)
                </h3>
                <p className="text-xs text-slate-500">
                  Sorted by total XP accumulated across all examinations
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-4 w-16 text-center">Rank</th>
                    <th className="p-4">Student</th>
                    <th className="p-4">Class</th>
                    <th className="p-4">School</th>
                    <th className="p-4">Tier / Level</th>
                    <th className="p-4 text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredStudents.map((st, index) => {
                    const rank = index + 1;
                    const isSelf = st.id === user?.id;
                    const level = getStudentLevel(st.xp_points || 0);

                    return (
                      <tr 
                        key={st.id} 
                        className={`transition-colors ${
                          isSelf 
                            ? 'bg-brand-50/70 dark:bg-brand-950/40 font-bold' 
                            : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                        }`}
                      >
                        <td className="p-4 text-center font-black">
                          {rank === 1 ? (
                            <span className="text-lg">🥇</span>
                          ) : rank === 2 ? (
                            <span className="text-lg">🥈</span>
                          ) : rank === 3 ? (
                            <span className="text-lg">🥉</span>
                          ) : (
                            <span className="text-slate-500 font-mono">#{rank}</span>
                          )}
                        </td>

                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar
                              name={st.full_name}
                              avatarUrl={st.avatar_url}
                              size="sm"
                            />
                            <div>
                              <span className="font-bold text-[#0B1C30] dark:text-[#D3E4FE] block">
                                {st.full_name}
                                {isSelf && (
                                  <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#760009] text-white font-bold">
                                    YOU
                                  </span>
                                )}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300">
                            Class {st.class}
                          </span>
                        </td>

                        <td className="p-4 text-slate-500">
                          {st.school_name || '—'}
                        </td>

                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${level.badge}`}>
                            {level.title}
                          </span>
                        </td>

                        <td className="p-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-black text-sm ${
                              (st.xp_points || 0) < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            <Zap
                              className={`h-3.5 w-3.5 ${
                                (st.xp_points || 0) < 0
                                  ? 'fill-red-500 text-red-500'
                                  : 'fill-amber-500 text-amber-500'
                              }`}
                            />
                            {st.xp_points || 0} XP
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* How to Earn XP Information Card */}
          <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-slate-800">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-5 w-5 text-amber-400" />
              <h3 className="text-base font-black">How to Earn More XP & Top the Leaderboard</h3>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Your XP increases every time you participate in examinations and perform well:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-amber-400 font-black block text-sm">+50 XP</span>
                <strong className="text-white block mt-0.5">Pass Base Reward</strong>
                <span className="text-slate-400 text-[11px]">Awarded when you pass any quiz</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-emerald-400 font-black block text-sm">+10 XP / Mark</span>
                <strong className="text-white block mt-0.5">Score Multiplier</strong>
                <span className="text-slate-400 text-[11px]">e.g. 15 marks scored = +150 XP</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-yellow-400 font-black block text-sm">+50 Bonus XP</span>
                <strong className="text-white block mt-0.5">High Distinctions</strong>
                <span className="text-slate-400 text-[11px]">Awarded for scoring 90% and above</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                <span className="text-blue-400 font-black block text-sm">+25 Bonus XP</span>
                <strong className="text-white block mt-0.5">Merit Bonus</strong>
                <span className="text-slate-400 text-[11px]">Awarded for scoring 75% and above</span>
              </div>

              <div className="p-3.5 rounded-2xl bg-red-500/15 border border-red-500/30">
                <span className="text-red-400 font-black block text-sm">-50 XP Penalty</span>
                <strong className="text-white block mt-0.5">Test Fail Deduction</strong>
                <span className="text-red-200/80 text-[11px]">Deducted if score is below passing marks</span>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
};
