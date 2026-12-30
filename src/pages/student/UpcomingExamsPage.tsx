import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Clock,
  BookOpen,
  Zap,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { DashboardSkeleton } from '../../components/common/SkeletonLoaders';
import type { Exam } from '../../types/database';

const getPublishMs = (exam: Exam): number | null => {
  const raw = exam.scheduled_at || exam.start_at;
  if (!raw) return null;
  const ms = new Date(raw).getTime();
  return Number.isNaN(ms) ? null : ms;
};

export const UpcomingExamsPage: React.FC = () => {
  const { profile } = useAuth();
  const studentClass = profile?.class || '10th';

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  // Keep schedule view fresh every 30s so unlocked exams drop out automatically
  useEffect(() => {
    const id = setInterval(() => setNowTs(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    const loadUpcoming = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('exams')
          .select('*, subject:subjects(id, name, class)')
          .eq('class', studentClass)
          .eq('status', 'scheduled')
          .order('scheduled_at', { ascending: true });

        if (error) throw error;
        if (active) {
          setExams((data || []) as Exam[]);
        }
      } catch (err) {
        console.error('Error loading upcoming exams:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUpcoming();
    return () => {
      active = false;
    };
  }, [studentClass]);

  const upcomingBySubject = useMemo(() => {
    const future = exams
      .filter((exam) => {
        const ms = getPublishMs(exam);
        return ms !== null && nowTs < ms;
      })
      .sort((a, b) => (getPublishMs(a) || 0) - (getPublishMs(b) || 0));

    const map = new Map<string, Exam[]>();
    for (const exam of future) {
      const subjectName = exam.subject?.name || 'General';
      if (!map.has(subjectName)) {
        map.set(subjectName, []);
      }
      map.get(subjectName)!.push(exam);
    }

    return Array.from(map.entries()).map(([subjectName, list]) => ({
      subjectName,
      exams: list,
      nextExam: list[0],
    }));
  }, [exams, nowTs]);

  const totalUpcoming = upcomingBySubject.reduce((sum, g) => sum + g.exams.length, 0);

  const toggleSubject = (subjectName: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [subjectName]: !prev[subjectName],
    }));
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Student Dashboard</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-headline text-xl sm:text-2xl font-extrabold text-[#0B1C30] dark:text-white">
                Upcoming Scheduled Exams
              </h1>
              <p className="text-xs text-[#59413E] dark:text-[#D3E4FE]/75">
                Class {studentClass} · Tap a subject below to view all scheduled tests
              </p>
            </div>
          </div>

          <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-600 text-white text-xs font-bold font-mono">
            <span>{totalUpcoming}</span>
            <span>Scheduled</span>
          </span>
        </div>
      </div>

      {/* Empty State */}
      {upcomingBySubject.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-[#26364A] bg-white dark:bg-[#0B1C30] p-12 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-400 mb-3" />
          <h2 className="text-base font-bold text-[#0B1C30] dark:text-white">
            No Upcoming Exams Scheduled
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            All scheduled exams for Class {studentClass} have already been published or none are scheduled yet.
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#760009] px-4 py-2 text-xs font-semibold text-white hover:bg-[#991B1B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>View Available Exams</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {upcomingBySubject.map(({ subjectName, exams: subjectExams, nextExam }) => {
            const isOpen = Boolean(expandedSubjects[subjectName]);
            const nextRaw = nextExam.scheduled_at || nextExam.start_at;

            return (
              <section
                key={subjectName}
                className="rounded-2xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#0B1C30] overflow-hidden shadow-sm"
              >
                {/* Subject Expander Header */}
                <button
                  type="button"
                  onClick={() => toggleSubject(subjectName)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#EFF4FF]/70 dark:hover:bg-[#102034] transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF4FF] dark:bg-[#1B2B3F] text-[#006399] dark:text-[#94CCFF] shrink-0">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-headline text-base font-bold text-[#0B1C30] dark:text-white">
                          {subjectName}
                        </h2>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                          {subjectExams.length} {subjectExams.length === 1 ? 'Exam' : 'Exams'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#59413E] dark:text-[#D3E4FE]/70 truncate mt-0.5">
                        Next: <strong className="font-semibold text-[#0B1C30] dark:text-white">{nextExam.title}</strong>
                        {nextRaw && (
                          <span className="font-mono">
                            {' '}·{' '}
                            {new Date(nextRaw).toLocaleString('en-IN', {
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

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006399] dark:text-[#94CCFF] shrink-0">
                    <span className="hidden sm:inline">{isOpen ? 'Hide' : 'Show All'}</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EFF4FF] dark:bg-[#1B2B3F] border border-[#E1BFBB]/60 dark:border-[#26364A]">
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </span>
                </button>

                {/* Expanded Scheduled Exams List */}
                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E1BFBB]/50 dark:border-[#26364A] bg-[#F8F9FF]/70 dark:bg-[#081525]/60">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {subjectExams.map((exam) => {
                        const publishRaw = exam.scheduled_at || exam.start_at;
                        const isDailyBite = Boolean(
                          exam.is_daily_bite || exam.exam_type === 'daily_bite'
                        );
                        const attemptsAllowed = exam.max_attempts || 1;

                        return (
                          <div
                            key={exam.id}
                            className="rounded-xl border border-sky-200 dark:border-sky-800/70 bg-white dark:bg-[#102034] p-4 flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                {isDailyBite ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70">
                                    <Zap className="h-3 w-3 fill-amber-500 text-amber-500" />
                                    Daily Bite
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70">
                                    Major Exam
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase bg-sky-600 text-white">
                                  Scheduled
                                </span>
                              </div>

                              <h3 className="text-sm font-bold text-[#0B1C30] dark:text-white line-clamp-2">
                                {exam.title}
                              </h3>

                              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-mono font-semibold text-[#0B1C30] dark:text-[#D3E4FE]">
                                  {exam.total_marks} Marks
                                </span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  {attemptsAllowed > 1 ? (
                                    <>
                                      <RotateCcw className="h-3 w-3" />
                                      <span>{attemptsAllowed >= 100 ? 'Unlimited' : `${attemptsAllowed} Attempts`}</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShieldCheck className="h-3 w-3" />
                                      <span>1 Attempt</span>
                                    </>
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 dark:border-[#26364A] flex items-center justify-between text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                              <span className="inline-flex items-center gap-1.5 font-mono">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                {publishRaw
                                  ? new Date(publishRaw).toLocaleString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                      hour: 'numeric',
                                      minute: '2-digit',
                                    })
                                  : 'Soon'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
