import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  HelpCircle,
  Users,
  Award,
  ShieldAlert,
  BarChart3,
  ArrowLeft,
  Radio,
  PanelLeft,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AdminSidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  suspiciousCount?: number;
}

let cachedAlertCount: number | null = null;

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  isOpen,
  onClose,
  suspiciousCount,
}) => {
  const location = useLocation();
  const [internalOpen, setInternalOpen] = useState(false);
  const [alertBadge, setAlertBadge] = useState<number>(suspiciousCount ?? cachedAlertCount ?? 0);

  useEffect(() => {
    if (typeof suspiciousCount === 'number') {
      cachedAlertCount = suspiciousCount;
      setAlertBadge(suspiciousCount);
      return;
    }
    if (cachedAlertCount !== null) return;
    supabase
      .from('suspicious_events')
      .select('id', { count: 'exact', head: true })
      .then(({ count }) => {
        if (typeof count === 'number') {
          cachedAlertCount = count;
          setAlertBadge(count);
        }
      });
  }, [suspiciousCount]);

  const drawerOpen = isOpen !== undefined ? isOpen : internalOpen;
  const closeDrawer = () => {
    setInternalOpen(false);
    onClose?.();
  };

  const navLinks = [
    { name: 'Overview', path: '/admin', icon: LayoutDashboard },
    { name: 'Examinations', path: '/admin/exams', icon: BookOpen },
    { name: 'Send Notifications', path: '/admin/notifications', icon: Radio },
    { name: 'Question Bank', path: '/admin/questions', icon: HelpCircle },
    { name: 'Student Accounts', path: '/admin/students', icon: Users },
    { name: 'Results & Scores', path: '/admin/results', icon: Award },
    {
      name: 'Suspicious Activity',
      path: '/admin/suspicious',
      icon: ShieldAlert,
      badge: alertBadge > 0 ? alertBadge : undefined,
    },
    { name: 'Performance Analytics', path: '/admin/analytics', icon: BarChart3 },
  ];

  const content = (
    <aside className="w-60 shrink-0 border-r border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#0B1C30] flex flex-col justify-between h-full p-4">
      <div className="space-y-4">
        <div className="px-3 py-2.5 rounded-lg bg-[#EFF4FF] dark:bg-[#102034] border border-[#E1BFBB]/70 dark:border-[#26364A]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#760009] dark:text-[#FFB4AC]">
            Teacher Portal
          </p>
          <p className="text-[11px] text-[#59413E] dark:text-[#E1BFBB]/75">
            Classes 4th to 10th
          </p>
        </div>

        <nav aria-label="Teacher Portal Navigation" className="space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={closeDrawer}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#760009] text-white dark:bg-[#991B1B] shadow-sm'
                    : 'text-[#59413E] dark:text-[#D3E4FE]/80 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] hover:text-[#0B1C30] dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-[#59413E]/70 dark:text-[#94CCFF]/70'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A]/50 dark:text-[#FFDAD6]'
                    }`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E1BFBB]/70 dark:border-[#26364A] pt-4">
        <Link
          to="/dashboard"
          onClick={closeDrawer}
          className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#59413E] dark:text-[#D3E4FE]/75 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] hover:text-[#0B1C30] dark:hover:text-white rounded-lg transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Exit to Student Dashboard</span>
        </Link>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop view */}
      <div className="hidden lg:block h-[calc(100vh-4rem)] sticky top-16 shrink-0">
        {content}
      </div>

      {/* Mobile / Tablet Quick Drawer Trigger */}
      <button
        type="button"
        onClick={() => setInternalOpen(true)}
        aria-label="Open Teacher Menu"
        className="lg:hidden fixed bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-full bg-[#760009] hover:bg-[#991B1B] text-white px-4 py-2.5 text-xs font-bold shadow-xl shadow-[#760009]/30 transition-transform active:scale-95"
      >
        <PanelLeft className="h-4 w-4" />
        <span>Admin Menu</span>
      </button>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#031427]/65 backdrop-blur-sm" onClick={closeDrawer} />
          <div className="relative z-10 w-60 max-w-[85vw] bg-white dark:bg-[#0B1C30] h-full shadow-2xl">
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close Teacher Menu"
              className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
            >
              <X className="h-4 w-4" />
            </button>
            {content}
          </div>
        </div>
      )}
    </>
  );
};
