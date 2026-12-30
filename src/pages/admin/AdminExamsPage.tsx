import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  BookOpen, 
  Clock, 
  HelpCircle, 
  Edit, 
  Trash2, 
  Filter,
  Radio,
  Bell,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Zap,
  Search,
  X
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { AdminSidebar } from '../../components/admin/AdminSidebar';
import { ExamFormModal } from '../../components/admin/ExamFormModal';
import { SendClassNotificationModal } from '../../components/admin/SendClassNotificationModal';
import { TableRowsSkeleton } from '../../components/common/SkeletonLoaders';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../context/ToastContext';
import { invalidateRedisCache, sanitizeSearchInput } from '../../utils/security';
import type { Exam, StudentClass, ExamStatus } from '../../types/database';

export const AdminExamsPage: React.FC = () => {
  const { showToast } = useToast();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examToEdit, setExamToEdit] = useState<Exam | null>(null);

  // Class Notification Modal state
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [selectedExamForNotif, setSelectedExamForNotif] = useState<Exam | null>(null);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('exams')
        .select('*, subject:subjects(*), questions(count), results(count)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setExams(data as any[]);
    } catch (err) {
      console.error('Error fetching exams:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const handleTogglePublish = async (exam: Exam) => {
    const newStatus: ExamStatus = exam.status === 'published' ? 'draft' : 'published';
    const previousExams = exams;
    setExams((prev) =>
      prev.map((e) => (e.id === exam.id ? { ...e, status: newStatus } : e))
    );
    showToast(
      `Exam ${newStatus === 'published' ? 'published' : 'moved to draft'}.`,
      'success'
    );
    try {
      const { error } = await supabase
        .from('exams')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', exam.id);
      if (error) throw error;
      invalidateRedisCache(['exams'], exam.class);
    } catch (err: any) {
      console.error('Error toggling status:', err);
      setExams(previousExams);
      showToast(`Could not update status: ${err.message || 'Please try again.'}`, 'error');
    }
  };

  const handleToggleAttemptPolicy = async (exam: Exam) => {
    const nextAttempts = (exam.max_attempts || 1) === 1 ? 3 : 1;
    const previousExams = exams;
    setExams((prev) =>
      prev.map((e) => (e.id === exam.id ? { ...e, max_attempts: nextAttempts } : e))
    );
    showToast(
      nextAttempts === 1 ? 'Set to 1 Attempt Only.' : 'Reattempts enabled (3x).',
      'success'
    );
    try {
      const { error } = await supabase
        .from('exams')
        .update({ max_attempts: nextAttempts, updated_at: new Date().toISOString() })
        .eq('id', exam.id);
      if (error) throw error;
      invalidateRedisCache(['exams'], exam.class);
    } catch (err: any) {
      console.error('Error toggling attempt policy:', err);
      setExams(previousExams);
      showToast(`Could not update attempt policy: ${err.message || 'Please try again.'}`, 'error');
    }
  };

  const handleDeleteExam = async (examId: string) => {
    if (!window.confirm('Are you sure you want to delete this examination? All student attempts and questions for this test will be removed.')) {
      return;
    }

    const previousExams = exams;
    const target = exams.find((e) => e.id === examId);
    setExams((prev) => prev.filter((e) => e.id !== examId));
    showToast('Examination removed.', 'info');

    try {
      const { error } = await supabase.from('exams').delete().eq('id', examId);
      if (error) throw error;
      invalidateRedisCache(['exams'], target?.class);
    } catch (err: any) {
      console.error('Error deleting exam:', err);
      setExams(previousExams);
      showToast(`Failed to delete exam: ${err.message || 'Please try again.'}`, 'error');
    }
  };

  const safeSearch = sanitizeSearchInput(debouncedSearch).toLowerCase();
  const filteredExams = exams.filter((e) => {
    if (selectedClass !== 'all' && e.class !== selectedClass) return false;
    if (selectedStatus !== 'all' && e.status !== selectedStatus) return false;
    if (selectedType === 'daily_bite' && !(e.is_daily_bite || e.exam_type === 'daily_bite')) return false;
    if (selectedType === 'standard' && (e.is_daily_bite || e.exam_type === 'daily_bite')) return false;
    if (safeSearch) {
      const matchTitle = e.title?.toLowerCase().includes(safeSearch);
      const matchTopic = e.topic?.toLowerCase().includes(safeSearch);
      const matchSubject = e.subject?.name?.toLowerCase().includes(safeSearch);
      if (!matchTitle && !matchTopic && !matchSubject) return false;
    }
    return true;
  });

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <AdminSidebar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto overflow-y-auto">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Manage Examinations
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Create, edit, schedule, configure reattempt rules, and broadcast push notifications to students
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {/* Send Class Notification Button */}
            <button
              onClick={() => {
                setSelectedExamForNotif(null);
                setIsNotifModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-500/25 hover:bg-indigo-700 transition-all"
              title="Broadcast Web Push Notification to a particular class"
            >
              <Radio className="h-4 w-4 animate-pulse" />
              <span>Send Class Push Notification</span>
            </button>

            {/* Create New Exam Button */}
            <button
              onClick={() => {
                setExamToEdit(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-brand-600 px-4.5 py-2.5 text-xs font-bold text-white shadow-md shadow-brand-500/25 hover:bg-brand-700 transition-all"
            >
              <Plus className="h-4 w-4" />
              <span>Create New Exam</span>
            </button>
          </div>
        </div>

        {/* Filter Controls with Debounced Search */}
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search exam title, topic, or subject..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-10 pr-8 py-1.5 text-xs focus:outline-none focus:border-brand-500"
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

          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Filter className="h-4 w-4" />
            <span className="hidden sm:inline">Filters:</span>
          </div>

          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="all">All Classes</option>
            <option value="4th">Class 4th</option>
            <option value="5th">Class 5th</option>
            <option value="6th">Class 6th</option>
            <option value="7th">Class 7th</option>
            <option value="8th">Class 8th</option>
            <option value="9th">Class 9th</option>
            <option value="10th">Class 10th</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft (Hidden)</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            <option value="all">All Formats (Full & Daily)</option>
            <option value="daily_bite">⚡ Daily Bites Only</option>
            <option value="standard">📚 Major Exams Only</option>
          </select>

          <span className="text-xs text-slate-400 ml-auto">
            Showing {filteredExams.length} examinations
          </span>
        </div>

        {/* Exams Table */}
        {loading ? (
          <TableRowsSkeleton rows={5} cols={7} />
        ) : filteredExams.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 p-12 text-center bg-white dark:bg-slate-900">
            <BookOpen className="mx-auto h-12 w-12 text-slate-400 mb-3" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No Examinations Found</h3>
            <p className="mt-1 text-xs text-slate-500">Create an examination to get started.</p>
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-semibold uppercase">
                  <tr>
                    <th className="p-4">Examination</th>
                    <th className="p-4">Class</th>
                    <th className="p-4">Subject</th>
                    <th className="p-4">Duration</th>
                    <th className="p-4">Marks</th>
                    <th className="p-4">Attempt Policy</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredExams.map((exam) => {
                    const isPublished = exam.status === 'published';
                    const qCount = (exam as any).questions?.[0]?.count || 0;
                    const subCount = (exam as any).results?.[0]?.count || 0;
                    const isSingleAttempt = (exam.max_attempts || 1) === 1;

                    return (
                      <tr key={exam.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {exam.title}
                            </span>
                            {(exam.is_daily_bite || exam.exam_type === 'daily_bite') && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 px-2 py-0.5 rounded-full shrink-0">
                                <Zap className="h-3 w-3 fill-amber-500 text-amber-500" />
                                Daily Bite
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] text-slate-400">
                              {qCount} Questions • Timer: {exam.timer_mode}
                            </span>
                            {subCount > 0 ? (
                              <Link
                                to={`/admin/results?examId=${exam.id}`}
                                className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 hover:underline"
                              >
                                {subCount} {subCount === 1 ? 'submission' : 'submissions'}
                              </Link>
                            ) : (
                              <span className="text-[10px] text-slate-400">0 submissions</span>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Class {exam.class}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500">
                          {exam.subject?.name || 'General'}
                        </td>
                        <td className="p-4 font-mono text-slate-600 dark:text-slate-400">
                          {exam.timer_mode === 'question' ? (
                            <span className="text-brand-600 dark:text-brand-400 font-bold">
                              {exam.duration_seconds < 60 ? `${exam.duration_seconds}s` : `${Math.round(exam.duration_seconds / 60)}m`} / Q
                            </span>
                          ) : exam.timer_mode === 'none' ? (
                            <span className="text-slate-400">None</span>
                          ) : (
                            <span>{Math.round(exam.duration_seconds / 60)}m</span>
                          )}
                        </td>
                        <td className="p-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                          {exam.total_marks}
                        </td>

                        {/* Attempt Policy Quick-Toggle Column */}
                        <td className="p-4">
                          {isSingleAttempt ? (
                            <button
                              type="button"
                              onClick={() => handleToggleAttemptPolicy(exam)}
                              title="Strict 1 Attempt. Click to switch to Allow Reattempts"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950 transition-colors border border-slate-200/60 dark:border-slate-700"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                              <span>1 Attempt Only</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleAttemptPolicy(exam)}
                              title="Reattempt Allowed. Click to switch to Strict 1 Attempt"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-brand-50 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300 hover:bg-brand-100 transition-colors border border-brand-200 dark:border-brand-900"
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                              <span>Reattempt (x{exam.max_attempts >= 100 ? '∞' : exam.max_attempts})</span>
                            </button>
                          )}
                        </td>

                        {/* Status Toggle */}
                        <td className="p-4">
                          <div className="flex flex-col items-start gap-1">
                            <button
                              type="button"
                              onClick={() => handleTogglePublish(exam)}
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase transition-colors ${
                                isPublished
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-100'
                                  : exam.status === 'scheduled'
                                  ? 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300 hover:bg-sky-100'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
                              }`}
                              title="Click to toggle publish status"
                            >
                              {exam.status}
                            </button>
                            {exam.status === 'scheduled' && (exam.scheduled_at || exam.start_at) && (
                              <span className="text-[10px] font-mono text-sky-700 dark:text-sky-300 whitespace-nowrap">
                                {new Date(exam.scheduled_at || exam.start_at!).toLocaleString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: 'numeric',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {/* Notify Class Button */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedExamForNotif(exam);
                                setIsNotifModalOpen(true);
                              }}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg dark:hover:bg-indigo-950"
                              title={`Broadcast Push Notification to Class ${exam.class}`}
                            >
                              <Bell className="h-4 w-4" />
                            </button>

                            <Link
                              to={`/admin/questions?examId=${exam.id}`}
                              className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg dark:hover:bg-brand-950"
                              title="Manage Questions"
                            >
                              <HelpCircle className="h-4 w-4" />
                            </Link>

                            <button
                              type="button"
                              onClick={() => {
                                setExamToEdit(exam);
                                setIsModalOpen(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                              title="Edit Settings & Attempt Policy"
                            >
                              <Edit className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteExam(exam.id)}
                              className="p-1.5 text-red-500 hover:text-red-700"
                              title="Delete Examination"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal for creating / editing examination */}
        <ExamFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSaved={(savedExam) => {
            if (savedExam) {
              setExams((prev) => {
                const exists = prev.some((e) => e.id === savedExam.id);
                if (exists) {
                  return prev.map((e) =>
                    e.id === savedExam.id
                      ? { ...e, ...savedExam }
                      : e
                  );
                }
                return [{ ...savedExam, questions: [{ count: 0 }], results: [{ count: 0 }] } as any, ...prev];
              });
              showToast(
                examToEdit ? 'Examination updated.' : 'Examination created!',
                'success'
              );
            } else {
              fetchExams();
            }
          }}
          examToEdit={examToEdit}
        />

        {/* Modal for broadcasting push notification to particular class */}
        <SendClassNotificationModal
          isOpen={isNotifModalOpen}
          onClose={() => setIsNotifModalOpen(false)}
          exams={exams}
          preselectedExam={selectedExamForNotif}
        />

      </main>
    </div>
  );
};
