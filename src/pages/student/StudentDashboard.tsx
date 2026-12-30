import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  GraduationCap, 
  BookOpen, 
  Clock, 
  CheckCircle, 
  Award, 
  Calendar, 
  ArrowRight, 
  AlertCircle, 
  Filter, 
  BarChart2,
  Share2,
  FileText,
  RotateCcw,
  Bell,
  Zap,
  Trophy,
  Edit3,
  Flame,
  Sparkles,
  Smartphone
} from 'lucide-react';
import { supabase, APP_CONFIG } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { usePWAInstall } from '../../context/PWAInstallContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { requestWebPushPermission } from '../../services/notificationService';
import { EditProfileModal } from '../../components/student/EditProfileModal';
import { PromoBannerModal } from '../../components/student/PromoBannerModal';
import { getStudentLevel } from './LeaderboardPage';
import { cleanupFinishedDailyQuestsForStudent } from '../../utils/xp';
import { sanitizeClassFilter } from '../../utils/security';
import { DashboardSkeleton } from '../../components/common/SkeletonLoaders';
import { UserAvatar } from '../../components/common/UserAvatar';
import type { Exam, Attempt, ExamResult, Subject } from '../../types/database';

const NEW_YEAR_2027_END_TS = new Date('2027-01-01T23:59:59+05:30').getTime();
const NEW_YEAR_DISMISS_KEY = 'elite_new_year_2027_poster_v1';
const MEGA_SERIES_DISMISS_KEY = 'elite_class10_mega_series_poster_v1';

export const StudentDashboard: React.FC = () => {
  const { profile, user, refreshProfile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [dailyQuestCompletions, setDailyQuestCompletions] = useState<Record<string, number>>({});
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'available' | 'daily_bites' | 'major_exams' | 'completed' | 'all'>('available');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [activePromo, setActivePromo] = useState<'none' | 'new_year_2027' | 'class10_mega_series'>('none');
  const [nowTs, setNowTs] = useState(() => Date.now());
  const queuedPromoTimerRef = useRef<number | null>(null);
  const { isInstalled, openInstallModal } = usePWAInstall();

  useEffect(() => {
    return () => {
      if (queuedPromoTimerRef.current !== null) {
        window.clearTimeout(queuedPromoTimerRef.current);
      }
    };
  }, []);

  // Queue promotional popups smoothly once per app session:
  // 1) Happy New Year 2027 poster for ALL students through end of 1 Jan 2027 IST
  // 2) Class 10th Mega Practice Series poster for Class 10th students only
  useEffect(() => {
    if (!profile?.class || typeof window === 'undefined') return;
    const profileClass = String(profile.class).trim();

    let isNewYearActive = false;
    let isNewYearDismissed = false;
    let isMegaDismissed = false;
    try {
      isNewYearActive = Date.now() <= NEW_YEAR_2027_END_TS;
      isNewYearDismissed = sessionStorage.getItem(NEW_YEAR_DISMISS_KEY) === 'dismissed';
      isMegaDismissed = sessionStorage.getItem(MEGA_SERIES_DISMISS_KEY) === 'dismissed';
    } catch {
      isNewYearActive = Date.now() <= NEW_YEAR_2027_END_TS;
    }

    const nextPromo =
      isNewYearActive && !isNewYearDismissed
        ? 'new_year_2027'
        : profileClass === '10th' && !isMegaDismissed
        ? 'class10_mega_series'
        : 'none';

    if (nextPromo === 'none') return;

    const timer = window.setTimeout(() => {
      setActivePromo(nextPromo);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [profile?.class]);

  const handleClosePromoBanner = () => {
    const closingPromo = activePromo;
    setActivePromo('none');

    try {
      if (closingPromo === 'new_year_2027') {
        sessionStorage.setItem(NEW_YEAR_DISMISS_KEY, 'dismissed');
      } else if (closingPromo === 'class10_mega_series') {
        sessionStorage.setItem(MEGA_SERIES_DISMISS_KEY, 'dismissed');
      }
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }

    // For Class 10th students, smoothly show the Mega Practice Series poster
    // right after the Happy New Year poster finishes its exit transition.
    if (
      closingPromo === 'new_year_2027' &&
      String(profile?.class || '').trim() === '10th' &&
      typeof window !== 'undefined'
    ) {
      let isMegaDismissed = false;
      try {
        isMegaDismissed = sessionStorage.getItem(MEGA_SERIES_DISMISS_KEY) === 'dismissed';
      } catch {
        // Ignore storage errors
      }
      if (!isMegaDismissed) {
        if (queuedPromoTimerRef.current !== null) {
          window.clearTimeout(queuedPromoTimerRef.current);
        }
        queuedPromoTimerRef.current = window.setTimeout(() => {
          queuedPromoTimerRef.current = null;
          setActivePromo('class10_mega_series');
        }, 380);
      }
    }
  };

  // Keep scheduled tests flipping live automatically without page refresh
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const studentClass = profile?.class || '10th';
  const userId = user?.id;

  useEffect(() => {
    let active = true;
    const safeClass = sanitizeClassFilter(studentClass, '10th');
    const cacheKey = userId ? `elite_dash_v1:${userId}:${safeClass}` : null;

    // 1. Instant hydrate from sessionStorage (stale-while-revalidate) so repeat visits show in 0ms
    let hydratedFromCache = false;
    if (cacheKey && typeof window !== 'undefined') {
      try {
        const raw = sessionStorage.getItem(cacheKey);
        if (raw) {
          const cached = JSON.parse(raw);
          if (Array.isArray(cached?.exams) && Array.isArray(cached?.subjects)) {
            setExams(cached.exams as Exam[]);
            setSubjects(cached.subjects as Subject[]);
            setAttempts((cached.attempts || []) as Attempt[]);
            setResults((cached.results || []) as ExamResult[]);
            setDailyQuestCompletions((cached.dailyQuestCompletions || {}) as Record<string, number>);
            setLoading(false);
            hydratedFromCache = true;
          }
        }
      } catch {
        // Ignore corrupted cache
      }
    }

    const loadDashboardData = async () => {
      if (!hydratedFromCache) {
        setLoading(true);
      }

      try {
        // 2. Single parallel round-trip directly to Supabase (eliminates 6-step waterfall & serverless cold start)
        const examsPromise = supabase
          .from('exams')
          .select('*, subject:subjects(id, name, class)')
          .eq('class', safeClass)
          .in('status', ['published', 'scheduled', 'completed'])
          .order('created_at', { ascending: false });

        const subjectsPromise = supabase
          .from('subjects')
          .select('id, name, class')
          .eq('class', safeClass)
          .order('name');

        const attemptsPromise = userId
          ? supabase
              .from('attempts')
              .select('id, exam_id, status, percentage')
              .eq('student_id', userId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as Attempt[] });

        const resultsPromise = userId
          ? supabase
              .from('results')
              .select(
                'id, exam_id, attempt_id, marks_obtained, total_marks, percentage, correct_count, incorrect_count, result_status, created_at, exam:exams(id, title, subject_id, exam_type, is_daily_bite, max_attempts)'
              )
              .eq('student_id', userId)
              .order('created_at', { ascending: false })
          : Promise.resolve({ data: [] as ExamResult[] });

        const completionsPromise = userId
          ? supabase
              .from('daily_quest_completions')
              .select('exam_id, attempts_used')
              .eq('student_id', userId)
          : Promise.resolve({ data: [] as { exam_id: string; attempts_used: number }[] });

        const [examsRes, subjectsRes, attemptsRes, resultsRes, completionsRes] = await Promise.all([
          examsPromise,
          subjectsPromise,
          attemptsPromise,
          resultsPromise,
          completionsPromise,
        ]);

        if (!active) return;

        const nextExams = (examsRes.data || []) as Exam[];
        const nextSubjects = (subjectsRes.data || []) as Subject[];
        const nextAttempts = (attemptsRes.data || []) as Attempt[];
        const nextResults = (resultsRes.data || []) as ExamResult[];

        const completionMap: Record<string, number> = {};
        (completionsRes.data || []).forEach((row: any) => {
          completionMap[row.exam_id] = row.attempts_used || 1;
        });

        setExams(nextExams);
        setSubjects(nextSubjects);
        setAttempts(nextAttempts);
        setResults(nextResults);
        setDailyQuestCompletions(completionMap);

        // Save snapshot for instant next render
        if (cacheKey && typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(
              cacheKey,
              JSON.stringify({
                exams: nextExams,
                subjects: nextSubjects,
                attempts: nextAttempts,
                results: nextResults,
                dailyQuestCompletions: completionMap,
                ts: Date.now(),
              })
            );
          } catch {
            // Ignore quota errors
          }
        }

        // 3. Run Daily Quest cleanup non-blocking in the background (0ms impact on initial render)
        if (userId) {
          cleanupFinishedDailyQuestsForStudent().catch(() => {});
        }
      } catch (err) {
        console.error('Error loading student dashboard:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboardData();

    return () => {
      active = false;
    };
  }, [studentClass, userId]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  // Calculate statistics
  const submittedCountPerExam: Record<string, number> = {};
  attempts.filter((a) => a.status === 'submitted').forEach((a) => {
    submittedCountPerExam[a.exam_id] = (submittedCountPerExam[a.exam_id] || 0) + 1;
  });

  const completedAttempts = attempts.filter((a) => a.status === 'submitted');
  const totalCompleted = completedAttempts.length;

  const totalScore = completedAttempts.reduce((acc, curr) => acc + (curr.percentage || 0), 0);
  const averagePercentage = totalCompleted > 0 ? Math.round(totalScore / totalCompleted) : 0;
  const highestScore = completedAttempts.length > 0
    ? Math.max(...completedAttempts.map((a) => a.percentage || 0))
    : 0;

  // Helper: check if a Daily Quest / Daily Bite has exhausted all allowed reattempts for this student
  const isDailyQuestExhausted = (exam?: Partial<Exam> | null, examId?: string) => {
    if (!exam) return false;
    const isDailyBite = Boolean(exam.is_daily_bite || exam.exam_type === 'daily_bite');
    if (!isDailyBite) return false;
    const id = exam.id || examId || '';
    const used = Math.max(
      submittedCountPerExam[id] || 0,
      dailyQuestCompletions[id] || 0
    );
    const allowed = exam.max_attempts || 1;
    return used >= allowed;
  };

  // Filter exams by selected subject & remove Daily Quests whose reattempts are over
  const filteredExams = exams.filter((exam) => {
    if (selectedSubject !== 'all' && exam.subject_id !== selectedSubject) {
      return false;
    }
    if (isDailyQuestExhausted(exam)) {
      return false;
    }
    return true;
  });

  // Helper: check scheduled publish window
  const getExamPublishMs = (exam: Exam): number | null => {
    const raw = exam.scheduled_at || exam.start_at;
    if (!raw) return null;
    const ms = new Date(raw).getTime();
    return Number.isNaN(ms) ? null : ms;
  };

  const getExamEndMs = (exam: Exam): number | null => {
    if (!exam.end_at) return null;
    const ms = new Date(exam.end_at).getTime();
    return Number.isNaN(ms) ? null : ms;
  };

  // Available if published OR scheduled time has arrived (and not past closing deadline)
  const availableExams = filteredExams.filter((exam) => {
    const endMs = getExamEndMs(exam);
    if (endMs !== null && nowTs > endMs) return false;

    const isLive =
      exam.status === 'published' ||
      (exam.status === 'scheduled' &&
        (getExamPublishMs(exam) === null || nowTs >= (getExamPublishMs(exam) as number)));

    if (!isLive) return false;
    const count = submittedCountPerExam[exam.id] || 0;
    const allowed = exam.max_attempts || 1;
    return count < allowed;
  });

  // Upcoming scheduled exams whose publish time is still in the future (sorted earliest first)
  const upcomingExams = filteredExams
    .filter((exam) => {
      if (exam.status !== 'scheduled') return false;
      const publishMs = getExamPublishMs(exam);
      return publishMs !== null && nowTs < publishMs;
    })
    .sort((a, b) => (getExamPublishMs(a) || 0) - (getExamPublishMs(b) || 0));

  // Dedicated partitioning for Daily Bites vs Major Exams
  const dailyBiteExams = availableExams.filter((e) => e.is_daily_bite || e.exam_type === 'daily_bite');
  const majorExams = availableExams.filter((e) => !e.is_daily_bite && e.exam_type !== 'daily_bite');

  const userCompletedResults = results.filter((res) => {
    if (selectedSubject !== 'all' && res.exam?.subject_id !== selectedSubject) {
      return false;
    }
    if (isDailyQuestExhausted(res.exam, res.exam_id)) {
      return false;
    }
    return true;
  });

  const getWhatsAppShareUrl = (result: ExamResult) => {
    const studentName = profile?.full_name || 'Student';
    const examTitle = result.exam?.title || 'Examination';
    const marks = `${result.marks_obtained} / ${result.total_marks}`;
    const percent = `${result.percentage}%`;
    const status = result.result_status.toUpperCase();
    const date = new Date(result.created_at).toLocaleDateString('en-IN');

    const message = 
      `*Elite_Classes Examination Result*\n\n` +
      `👤 *Student:* ${studentName}\n` +
      `🏷️ *Class:* ${studentClass}\n` +
      `📝 *Exam:* ${examTitle}\n` +
      `🎯 *Score:* ${marks} (${percent})\n` +
      `🏆 *Status:* ${status}\n` +
      `📅 *Date:* ${date}\n` +
      `🔑 *Result ID:* ${result.id.slice(0, 8)}\n\n` +
      `_Powered by Vinay Prajapati_`;

    return `https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent(message)}`;
  };

  const renderExamCard = (exam: Exam) => {
    const attemptsDone = submittedCountPerExam[exam.id] || 0;
    const isReattempt = attemptsDone > 0;
    const isDailyBite = exam.is_daily_bite || exam.exam_type === 'daily_bite';

    return (
      <div
        key={exam.id}
        className={`rounded-3xl border bg-white dark:bg-slate-900 p-6 flex flex-col justify-between shadow-sm hover:shadow-md transition-all relative overflow-hidden ${
          isDailyBite
            ? 'border-amber-300 dark:border-amber-700/60 hover:border-amber-400 dark:hover:border-amber-500 shadow-amber-500/5'
            : 'border-slate-200/80 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700'
        }`}
      >
        {isDailyBite && (
          <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1 shadow-sm">
            <Zap className="h-3 w-3 fill-slate-950" />
            <span>Daily Bite</span>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
              isDailyBite 
                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/60 dark:border-amber-800/60'
                : 'bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border-brand-200/50'
            }`}>
              {exam.subject?.name || 'General'}
            </span>
            {isReattempt ? (
              <span className="text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                Reattempt ({attemptsDone}/{exam.max_attempts >= 100 ? '∞' : exam.max_attempts})
              </span>
            ) : (
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                isDailyBite 
                  ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60'
                  : 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950'
              }`}>
                {exam.max_attempts === 1 ? '1 Attempt Only' : 'Reattempts Allowed'}
              </span>
            )}
          </div>

          <h3 className="text-base font-bold text-slate-900 dark:text-white line-clamp-2">
            {exam.title}
          </h3>

          {exam.topic && (
            <p className="text-xs text-slate-500 mt-1">Topic: {exam.topic}</p>
          )}

          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
            {exam.description || (isDailyBite ? '⚡ Fast daily practice bite to refresh key concepts and gain XP.' : 'Comprehensive test evaluating subject comprehension.')}
          </p>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>
                {exam.timer_mode === 'question'
                  ? `${exam.duration_seconds < 60 ? `${exam.duration_seconds}s` : `${Math.round(exam.duration_seconds / 60)}m`} / Q`
                  : exam.timer_mode === 'none'
                  ? 'No Limit'
                  : `${Math.round(exam.duration_seconds / 60)} Mins`}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-slate-400" />
              <span>{exam.total_marks} Marks</span>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <Link
            to={`/exam/${exam.id}/instructions`}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white shadow-sm transition-all ${
              isReattempt
                ? 'bg-indigo-600 hover:bg-indigo-700'
                : isDailyBite
                ? 'bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 shadow-amber-500/20'
                : 'bg-brand-600 hover:bg-brand-700'
            }`}
          >
            {isReattempt && <RotateCcw className="h-3.5 w-3.5" />}
            {isDailyBite && !isReattempt && <Zap className="h-3.5 w-3.5 fill-slate-950" />}
            <span>
              {isReattempt 
                ? `Reattempt Quiz (Attempt ${attemptsDone + 1})` 
                : isDailyBite 
                ? 'Take Daily Bite' 
                : 'Start Examination'}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Academic Welcome Card: Profile Photo, Class Badge, Welcome + Full Name, and Enable Alerts only if disabled */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#760009] via-[#880E1B] to-[#00466F] px-5 py-6 sm:px-8 sm:py-7 text-white shadow-lg shadow-[#760009]/15 mb-6 border border-white/15">
        {/* Decorative layered glow & academic watermark so the card feels rich without text clutter */}
        <div className="pointer-events-none absolute -top-16 -left-16 h-48 w-48 rounded-full bg-[#FF6B6B]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-12 h-56 w-56 rounded-full bg-[#94CCFF]/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        />
        <GraduationCap
          className="pointer-events-none absolute -right-5 -bottom-6 h-36 w-36 sm:h-44 sm:w-44 text-white/[0.08] -rotate-12"
          strokeWidth={1.5}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="shrink-0 rounded-full p-1 bg-white/15 ring-1 ring-white/30 shadow-xl backdrop-blur-sm">
              <UserAvatar
                name={profile?.full_name || user?.email}
                avatarUrl={profile?.avatar_url}
                size="lg"
                className="border-2 border-white/90 bg-white/20 text-white shadow-inner"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-sm shadow-sm">
                  <GraduationCap className="h-3 w-3 shrink-0" />
                  <span>Class {studentClass}</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-white/80 leading-tight">
                Welcome,
              </p>
              <h1 className="font-headline text-2xl sm:text-[28px] font-extrabold tracking-tight leading-snug break-words text-white drop-shadow-sm">
                {profile?.full_name || 'Student'}
              </h1>
            </div>
          </div>

          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted' && (
            <button
              type="button"
              onClick={async () => {
                await requestWebPushPermission(profile?.class || 'all', user?.id);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#760009] hover:bg-[#EFF4FF] px-4 py-2.5 text-xs font-bold transition-colors shadow-md shrink-0 w-full sm:w-auto"
              title="Enable browser system push notifications"
            >
              <Bell className="h-4 w-4" />
              <span>Enable Alerts</span>
            </button>
          )}
        </div>
      </div>

      {/* XP Points & Leaderboard Spotlight */}
      <div className="rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] p-4 sm:p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300 shrink-0">
            <Zap className="h-6 w-6 fill-current" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`font-mono text-xl sm:text-2xl font-bold tabular-nums ${
                  (profile?.xp_points || 0) < 0
                    ? 'text-[#BA1A1A] dark:text-[#FFB4AB]'
                    : 'text-[#0B1C30] dark:text-[#D3E4FE]'
                }`}
              >
                {profile?.xp_points || 0} XP
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-[#FEF3C7] text-[#78350F] dark:bg-amber-950/70 dark:text-amber-300 font-bold uppercase tracking-wide">
                {getStudentLevel(profile?.xp_points || 0).title}
              </span>
            </div>
            <p className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70 mt-0.5">
              Pass tests to earn +50 XP &amp; +10 XP/mark · Failing a test deducts <span className="font-mono font-semibold text-[#BA1A1A] dark:text-[#FFB4AB]">-50 XP</span>.
            </p>
          </div>
        </div>

        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#006399] hover:bg-[#00527F] text-white font-semibold text-xs shadow-sm transition-colors shrink-0"
        >
          <Trophy className="h-4 w-4" />
          <span>View Leaderboard</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#59413E] dark:text-[#E1BFBB]/80 uppercase tracking-wider">Available</span>
            <div className="p-2 rounded-lg bg-[#EFF4FF] dark:bg-[#1B2B3F] text-[#006399] dark:text-[#94CCFF]">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-bold tabular-nums text-[#0B1C30] dark:text-[#D3E4FE]">
            {availableExams.length}
          </p>
          <span className="text-xs text-[#59413E]/80 dark:text-[#D3E4FE]/60">Ready to attempt</span>
        </div>

        <div className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#59413E] dark:text-[#E1BFBB]/80 uppercase tracking-wider">Completed</span>
            <div className="p-2 rounded-lg bg-[#DCFCE7] dark:bg-emerald-950/70 text-[#15803D] dark:text-emerald-300">
              <CheckCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-bold tabular-nums text-[#0B1C30] dark:text-[#D3E4FE]">
            {totalCompleted}
          </p>
          <span className="text-xs text-[#59413E]/80 dark:text-[#D3E4FE]/60">Evaluated tests</span>
        </div>

        <div className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#59413E] dark:text-[#E1BFBB]/80 uppercase tracking-wider">Average</span>
            <div className="p-2 rounded-lg bg-[#FEDAD6] dark:bg-[#59413E]/60 text-[#760009] dark:text-[#FFB4AC]">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-bold tabular-nums text-[#0B1C30] dark:text-[#D3E4FE]">
            {averagePercentage}%
          </p>
          <span className="text-xs text-[#59413E]/80 dark:text-[#D3E4FE]/60">Overall score</span>
        </div>

        <div className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#59413E] dark:text-[#E1BFBB]/80 uppercase tracking-wider">Top Score</span>
            <div className="p-2 rounded-lg bg-[#FEF3C7] dark:bg-amber-950/70 text-[#B45309] dark:text-amber-300">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-2 font-mono text-2xl sm:text-[26px] font-bold tabular-nums text-[#0B1C30] dark:text-[#D3E4FE]">
            {highestScore}%
          </p>
          <span className="text-xs text-[#59413E]/80 dark:text-[#D3E4FE]/60">Highest achieved</span>
        </div>
      </div>

      {/* Upcoming Exams Bar (only visible when scheduled exams exist; opens dedicated /upcoming-exams page) */}
      {upcomingExams.length > 0 && (
        <Link
          to="/upcoming-exams"
          className="mb-6 rounded-xl border border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-[#0D1E33] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-sky-100/70 dark:hover:bg-[#132944] transition-colors shadow-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-[#0B1C30] dark:text-[#D3E4FE]">
                  Upcoming Exams
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-sky-600 text-white">
                  {upcomingExams.length}
                </span>
              </div>
              <p className="text-[11px] text-sky-800/85 dark:text-sky-300/80 truncate mt-0.5">
                Next: <strong className="font-semibold">{upcomingExams[0].title}</strong>
                {(upcomingExams[0].scheduled_at || upcomingExams[0].start_at) && (
                  <span className="font-mono">
                    {' '}·{' '}
                    {new Date(
                      upcomingExams[0].scheduled_at || upcomingExams[0].start_at!
                    ).toLocaleString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
            <span className="hidden sm:inline">View Schedule</span>
            <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      )}

      {/* Subject Filter Bar & Category Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
        
        {/* Category Tabs */}
        <div className="flex items-center gap-1 sm:gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800/80 w-full sm:w-auto overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('available')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'available'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All Available ({availableExams.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('daily_bites')}
            className={`flex-1 sm:flex-none inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'daily_bites'
                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/20'
                : 'text-amber-600 dark:text-amber-400 hover:text-amber-700'
            }`}
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            <span>Daily Bites ({dailyBiteExams.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('major_exams')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'major_exams'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            📚 Major Exams ({majorExams.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'completed'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Completed Tests ({userCompletedResults.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'all'
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All Exams ({filteredExams.length})
          </button>
        </div>

        {/* Subject Filter Dropdown */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-slate-400 shrink-0" />
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full sm:w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-brand-500"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'available' && (
        <div className="space-y-10">
          {availableExams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
              <CheckCircle className="mx-auto h-12 w-12 text-emerald-500 mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                All Caught Up!
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                No pending examinations or daily bites for Class {studentClass} right now. Check back soon for upcoming tests.
              </p>
            </div>
          ) : (
            <>
              {/* Daily Bites Section (If any available) */}
              {dailyBiteExams.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 shrink-0">
                        <Zap className="h-5 w-5 fill-amber-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                            Daily Bites ⚡
                          </h2>
                          <span className="text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-extrabold border border-amber-500/30">
                            Daily Short Quizzes ({dailyBiteExams.length})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Quick 5-10 minute practice quizzes to sharpen concepts, score quick marks, and boost XP streak!
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {dailyBiteExams.map(renderExamCard)}
                  </div>
                </div>
              )}

              {/* Major Examinations Section (If any available) */}
              {majorExams.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 shrink-0">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                            Major Examinations 📚
                          </h2>
                          <span className="text-[10px] sm:text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-extrabold border border-indigo-500/30">
                            Full Tests ({majorExams.length})
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Comprehensive assessments, chapter tests, and scheduled term examinations.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {majorExams.map(renderExamCard)}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Dedicated Daily Bites Tab */}
      {activeTab === 'daily_bites' && (
        <div>
          {dailyBiteExams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-amber-300/60 dark:border-amber-800/60 p-12 text-center bg-white dark:bg-slate-900">
              <Zap className="mx-auto h-12 w-12 text-amber-500 mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No Daily Bites Right Now
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                All daily bites completed or none scheduled for today. Check back tomorrow morning for new quick quizzes!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {dailyBiteExams.map(renderExamCard)}
            </div>
          )}
        </div>
      )}

      {/* Dedicated Major Exams Tab */}
      {activeTab === 'major_exams' && (
        <div>
          {majorExams.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
              <BookOpen className="mx-auto h-12 w-12 text-slate-400 mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No Major Examinations Available
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                No comprehensive examinations pending for Class {studentClass}. Check the Daily Bites section for quick tests!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {majorExams.map(renderExamCard)}
            </div>
          )}
        </div>
      )}

      {activeTab === 'completed' && (
        <div>
          {userCompletedResults.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
              <FileText className="mx-auto h-12 w-12 text-slate-400 mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No Completed Examinations
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                You haven't completed any examinations yet. Start with one of the available tests!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {userCompletedResults.map((result) => {
                const isPass = result.result_status === 'pass';
                const exam = result.exam;

                return (
                  <div
                    key={result.id}
                    className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                          isPass
                            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 border border-emerald-200'
                            : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-400 border border-red-200'
                        }`}>
                          {isPass ? 'Passed' : 'Needs Improvement'}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(result.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {exam?.title || 'Examination'}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                        <span>Score: <strong className="text-slate-800 dark:text-slate-200">{result.marks_obtained} / {result.total_marks}</strong></span>
                        <span>•</span>
                        <span>Percentage: <strong className={isPass ? 'text-emerald-600' : 'text-red-600'}>{result.percentage}%</strong></span>
                        <span>•</span>
                        <span>Correct: {result.correct_count}</span>
                        <span>•</span>
                        <span>Incorrect: {result.incorrect_count}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800 w-full sm:w-auto">
                      <Link
                        to={`/exam/${result.exam_id}/result/${result.attempt_id}`}
                        className="flex-1 sm:flex-none inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors text-center"
                      >
                        Scorecard
                      </Link>

                      {exam?.allow_review && (
                        <Link
                          to={`/exam/${result.exam_id}/review/${result.attempt_id}`}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center rounded-xl border border-brand-200 bg-brand-50 dark:bg-brand-950/60 px-3 py-2 text-xs font-semibold text-brand-700 dark:text-brand-300 hover:bg-brand-100 transition-colors text-center"
                        >
                          Review Answers
                        </Link>
                      )}

                      {((submittedCountPerExam[result.exam_id] || 0) < (exam?.max_attempts || 1)) && (
                        <Link
                          to={`/exam/${result.exam_id}/instructions`}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors text-center"
                          title="Reattempt this quiz"
                        >
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                          <span>Reattempt</span>
                        </Link>
                      )}

                      <a
                        href={getWhatsAppShareUrl(result)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition-all shrink-0 text-center"
                        title="Share Result on WhatsApp with Teacher"
                      >
                        <Share2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Share on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'all' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExams.map((exam) => {
            const count = submittedCountPerExam[exam.id] || 0;
            const allowed = exam.max_attempts || 1;
            const canAttempt = count < allowed;
            const isReattempt = count > 0 && canAttempt;

            return (
              <div
                key={exam.id}
                className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-brand-600 dark:text-brand-400">
                      {exam.subject?.name || 'Class ' + exam.class}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      !canAttempt 
                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800' 
                        : isReattempt 
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950' 
                        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950'
                    }`}>
                      {!canAttempt 
                        ? 'Attempt Limit Reached' 
                        : isReattempt 
                        ? `Reattempt (${count}/${allowed >= 100 ? '∞' : allowed})` 
                        : 'Available'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{exam.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{exam.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                  {!canAttempt ? (
                    <span className="block text-center text-xs font-semibold text-slate-400 py-1">
                      Submitted ({count}/{allowed} Attempts Used)
                    </span>
                  ) : (
                    <Link
                      to={`/exam/${exam.id}/instructions`}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white transition-all ${
                        isReattempt ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-brand-600 hover:bg-brand-700'
                      }`}
                    >
                      {isReattempt && <RotateCcw className="h-3.5 w-3.5" />}
                      <span>{isReattempt ? `Reattempt Quiz (Attempt ${count + 1})` : 'Take Examination'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />

      {/* Promotional Poster Popup Queue */}
      <PromoBannerModal
        isOpen={activePromo === 'new_year_2027'}
        onClose={handleClosePromoBanner}
        imageSrc="/images/happy-new-year-2027.jpg?v=2"
        imageAlt="Happy New Year 2027 wishes from Elite_Classes"
      />

      <PromoBannerModal
        isOpen={activePromo === 'class10_mega_series'}
        onClose={handleClosePromoBanner}
        imageSrc="/images/class10-mega-practice-series.jpg"
        imageAlt="Class 10th Mega Practice Series starting 1st January 2027"
        ctaTo="/upcoming-exams"
        ctaLabel="View Test Schedule"
      />

    </div>
  );
};
