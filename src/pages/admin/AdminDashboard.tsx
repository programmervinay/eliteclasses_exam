import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Award,
  ShieldAlert,
  Plus,
  TrendingUp,
  ArrowRight,
  Bell,
} from 'lucide-react';
import { supabase, APP_CONFIG } from '../../lib/supabase';
import { StatCard } from '../../components/admin/StatCard';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { ExamFormModal } from '../../components/admin/ExamFormModal';
import { AdminOverviewSkeleton } from '../../components/common/SkeletonLoaders';
import { UserAvatar } from '../../components/common/UserAvatar';
import type { Profile, Exam, ExamResult, SuspiciousEvent } from '../../types/database';

export const AdminDashboard: React.FC = () => {
  const [students, setStudents] = useState<Profile[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [suspiciousEvents, setSuspiciousEvents] = useState<SuspiciousEvent[]>([]);
  const [suspiciousTotalCount, setSuspiciousTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [{ data: stData }, { data: exData }, { data: resData, error: resErr }, { data: spData, error: spErr, count: spCount }] =
        await Promise.all([
          supabase.from('profiles').select('*').order('created_at', { ascending: false }),
          supabase.from('exams').select('*, subject:subjects(*)').order('created_at', { ascending: false }),
          supabase
            .from('results')
            .select('*, student:profiles(*), exam:exams(*)')
            .order('created_at', { ascending: false })
            .limit(10),
          supabase
            .from('suspicious_events')
            .select('*, student:profiles(*), exam:exams(*)', { count: 'exact' })
            .order('occurred_at', { ascending: false })
            .limit(5),
        ]);

      if (stData) setStudents(stData as Profile[]);
      if (exData) setExams(exData as Exam[]);
      if (typeof spCount === 'number') setSuspiciousTotalCount(spCount);

      const pMap = new Map((stData || []).map((p: any) => [p.id, p]));
      const eMap = new Map((exData || []).map((e: any) => [e.id, e]));

      if (!resErr && resData) {
        setResults(resData as ExamResult[]);
      } else {
        const { data: rawRes } = await supabase
          .from('results')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);
        setResults(
          (rawRes || []).map((r: any) => ({
            ...r,
            student: pMap.get(r.student_id),
            exam: eMap.get(r.exam_id),
          })) as ExamResult[]
        );
      }

      if (!spErr && spData) {
        setSuspiciousEvents(spData as SuspiciousEvent[]);
      } else {
        const { data: rawSp } = await supabase
          .from('suspicious_events')
          .select('*')
          .order('occurred_at', { ascending: false })
          .limit(5);
        setSuspiciousEvents(
          (rawSp || []).map((s: any) => ({
            ...s,
            student: pMap.get(s.student_id),
            exam: eMap.get(s.exam_id),
          })) as SuspiciousEvent[]
        );
      }
    } catch (err) {
      console.error('Error loading admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] bg-[#F8F9FF] dark:bg-[#031427]">
        <AdminSidebar />
        <AdminOverviewSkeleton />
      </div>
    );
  }

  const registeredStudents = students.filter((s) => s.role === 'student');
  const publishedExams = exams.filter((e) => e.status === 'published');
  const avgScore = results.length > 0
    ? Math.round(results.reduce((acc, r) => acc + (r.percentage || 0), 0) / results.length)
    : 0;

  const classCounts: Record<string, number> = {
    '4th': 0,
    '5th': 0,
    '6th': 0,
    '7th': 0,
    '8th': 0,
    '9th': 0,
    '10th': 0,
  };
  registeredStudents.forEach((st) => {
    if (classCounts[st.class] !== undefined) {
      classCounts[st.class] += 1;
    }
  });

  const highestClassCount = Math.max(...Object.values(classCounts), 0);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-[#F8F9FF] dark:bg-[#031427]">
      <AdminSidebar suspiciousCount={suspiciousTotalCount} />

      <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        {/* Page Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-headline text-2xl sm:text-[26px] font-bold tracking-tight text-[#0B1C30] dark:text-[#D3E4FE]">
              Teacher Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#59413E] dark:text-[#E1BFBB]/80">
              Powered by {APP_CONFIG.creator} · Real-time overview of examinations &amp; student submissions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin/notifications"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white dark:bg-[#102034] border border-[#E1BFBB] dark:border-[#26364A] px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B1C30] dark:text-[#D3E4FE] shadow-sm hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-colors"
              title="Broadcast Web Push Notifications to students"
            >
              <Bell className="h-4 w-4 text-[#006399] dark:text-[#94CCFF]" />
              <span>Send Notifications</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsExamModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#760009] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#991B1B] transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Create Examination</span>
            </button>
          </div>
        </section>

        {/* 4 KPI Metric Cards */}
        <section aria-label="Key Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <StatCard
            title="Total Students"
            value={registeredStudents.length}
            subtitle="Registered across 4th–10th"
            icon={Users}
            color="brand"
          />
          <StatCard
            title="Active Exams"
            value={publishedExams.length}
            subtitle={`${exams.length} Total created`}
            icon={BookOpen}
            color="emerald"
          />
          <StatCard
            title="Evaluated Tests"
            value={results.length}
            subtitle="Completed student attempts"
            icon={Award}
            color="purple"
          />
          <StatCard
            title="Class Average"
            value={`${avgScore}%`}
            subtitle="Across all evaluations"
            icon={TrendingUp}
            color="amber"
          />
        </section>

        {/* Students by Class Standard (7-col Strip) */}
        <section className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-4 sm:p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-sm font-bold uppercase tracking-wider text-[#0B1C30] dark:text-[#D3E4FE]">
              Students by Class Standard
            </h2>
            <Link
              to="/admin/students"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline"
            >
              <span>View All Students</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {Object.entries(classCounts).map(([cls, count]) => {
              const isTop = highestClassCount > 0 && count === highestClassCount;
              return (
                <Link
                  key={cls}
                  to="/admin/students"
                  className={`rounded-lg border p-3 text-center flex flex-col items-center gap-1 transition-colors ${
                    isTop
                      ? 'bg-[#E5EEFF] border-[#006399] dark:bg-[#1B2B3F] dark:border-[#94CCFF]'
                      : 'bg-[#EFF4FF] border-[#E1BFBB]/70 hover:bg-[#E5EEFF] dark:bg-[#0B1C30] dark:border-[#26364A] dark:hover:bg-[#1B2B3F]'
                  }`}
                >
                  <span
                    className={`text-xs font-semibold ${
                      isTop
                        ? 'text-[#006399] dark:text-[#94CCFF]'
                        : 'text-[#59413E] dark:text-[#E1BFBB]/80'
                    }`}
                  >
                    Class {cls}
                  </span>
                  <span
                    className={`font-mono text-2xl font-bold tabular-nums ${
                      count > 0
                        ? 'text-[#0B1C30] dark:text-[#D3E4FE]'
                        : 'text-[#59413E]/60 dark:text-[#D3E4FE]/40'
                    }`}
                  >
                    {count}
                  </span>
                  <span className="text-[11px] text-[#59413E]/80 dark:text-[#D3E4FE]/60">
                    Enrolled
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Bottom Split: 8-Col Submissions Table + 4-Col Monitoring Alerts */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Recent Examination Submissions */}
          <div className="lg:col-span-8 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline text-lg font-semibold text-[#0B1C30] dark:text-[#D3E4FE]">
                Recent Examination Submissions
              </h2>
              <Link
                to="/admin/results"
                className="text-xs font-semibold text-[#006399] dark:text-[#94CCFF] hover:underline whitespace-nowrap"
              >
                View All Results
              </Link>
            </div>

            <div className="w-full overflow-x-auto rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] shadow-sm">
              {results.length === 0 ? (
                <p className="text-xs text-[#59413E] dark:text-[#D3E4FE]/60 py-10 text-center">
                  No student submissions recorded yet.
                </p>
              ) : (
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead className="bg-[#EFF4FF] dark:bg-[#0B1C30] border-b border-[#E1BFBB]/70 dark:border-[#26364A]">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
                        Student
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
                        Class
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
                        Examination
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
                        Score
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80">
                        Status
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#59413E] dark:text-[#E1BFBB]/80 text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E1BFBB]/50 dark:divide-[#26364A]">
                    {results.map((res) => (
                      <tr
                        key={res.id}
                        className="hover:bg-[#EFF4FF]/70 dark:hover:bg-[#1B2B3F]/60 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              name={res.student?.full_name}
                              avatarUrl={res.student?.avatar_url}
                              size="xs"
                            />
                            <span className="text-sm font-semibold text-[#0B1C30] dark:text-[#D3E4FE] whitespace-nowrap">
                              {res.student?.full_name || 'Student'}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#59413E] dark:text-[#D3E4FE]/75 whitespace-nowrap">
                          Class {res.student?.class}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#0B1C30] dark:text-[#D3E4FE] max-w-[200px] truncate">
                          {res.exam?.title}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-[#0B1C30] dark:text-[#D3E4FE] whitespace-nowrap">
                          {res.marks_obtained}/{res.total_marks} ({res.percentage}%)
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                              res.result_status === 'pass'
                                ? 'bg-[#DCFCE7] text-[#14532D] dark:bg-emerald-950/70 dark:text-emerald-300'
                                : 'bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A]/50 dark:text-[#FFB4AC]'
                            }`}
                          >
                            {res.result_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Link
                            to={`/exam/${res.exam_id}/review/${res.attempt_id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EFF4FF] hover:bg-[#E5EEFF] text-[#006399] dark:bg-[#1B2B3F] dark:text-[#94CCFF] text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            <span>Review</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Monitoring Alerts */}
          <div className="lg:col-span-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline text-lg font-semibold text-[#0B1C30] dark:text-[#D3E4FE] flex items-center gap-1.5">
                <ShieldAlert className="h-5 w-5 text-[#B45309] dark:text-amber-400" />
                <span>Monitoring Alerts</span>
              </h2>
              <Link
                to="/admin/suspicious"
                className="text-xs font-semibold text-[#B45309] dark:text-amber-400 hover:underline whitespace-nowrap"
              >
                View Log
              </Link>
            </div>

            <div className="rounded-xl border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] p-3 shadow-sm space-y-2.5">
              {suspiciousEvents.length === 0 ? (
                <p className="text-xs text-[#59413E] dark:text-[#D3E4FE]/60 py-8 text-center">
                  No suspicious interruptions recorded.
                </p>
              ) : (
                suspiciousEvents.map((evt) => (
                  <article
                    key={evt.id}
                    className="p-3 rounded-lg bg-[#EFF4FF] dark:bg-[#0B1C30] border border-[#E1BFBB]/60 dark:border-[#26364A] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0B1C30] dark:text-[#D3E4FE] truncate">
                        {evt.student?.full_name || 'Student'}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#59413E] dark:text-[#D3E4FE]/70 shrink-0">
                        {new Date(evt.occurred_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#FEF3C7] text-[#78350F] dark:bg-amber-950/70 dark:text-amber-300">
                        {evt.event_type.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#59413E] dark:text-[#D3E4FE]/70 truncate">
                      {evt.exam?.title}
                    </p>
                  </article>
                ))
              )}
            </div>
          </div>
        </section>

        <ExamFormModal
          isOpen={isExamModalOpen}
          onClose={() => setIsExamModalOpen(false)}
          onSaved={loadData}
        />
      </main>
    </div>
  );
};
