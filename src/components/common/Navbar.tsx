import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
  BookOpen,
  BarChart2,
  MessageSquare,
  Radio,
  Trophy,
  Smartphone,
  HelpCircle,
  Award,
  Camera,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { usePWAInstall } from '../../context/PWAInstallContext';
import { APP_CONFIG } from '../../lib/supabase';
import { NotificationBell } from './NotificationBell';
import { UserAvatar } from './UserAvatar';
import { EditProfileModal } from '../student/EditProfileModal';

export const Navbar: React.FC = () => {
  const { user, profile, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { isInstalled, openInstallModal } = usePWAInstall();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  const navLinkClass = (path: string) =>
    `relative inline-flex h-9 items-center gap-1.5 px-2.5 xl:px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] active:scale-[0.97] ${
      isActive(path)
        ? 'bg-[#EFF4FF] text-[#760009] dark:bg-[#1B2B3F] dark:text-[#FFB4AC] after:absolute after:bottom-0.5 after:left-2.5 after:right-2.5 after:h-[2px] after:rounded-full after:bg-[#760009] dark:after:bg-[#FFB4AC]'
        : 'text-[#59413E] hover:bg-[#EFF4FF]/90 hover:text-[#0B1C30] dark:text-[#D3E4FE]/80 dark:hover:bg-[#1B2B3F] dark:hover:text-[#D3E4FE]'
    }`;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 w-full border-b transition-all duration-300 ${
          isScrolled
            ? 'border-[#E1BFBB]/90 bg-white/[0.88] backdrop-blur-xl shadow-[0_1px_0_rgba(11,28,48,0.05),0_10px_28px_-14px_rgba(11,28,48,0.16)] dark:border-[#26364A] dark:bg-[#0B1C30]/[0.88] dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.55)]'
            : 'border-[#E1BFBB]/60 bg-white/[0.96] backdrop-blur-md dark:border-[#26364A]/80 dark:bg-[#0B1C30]/[0.96]'
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-2.5 sm:gap-3 px-3 sm:px-6">
          {/* Left: Brand + Single-line Shortcuts */}
          <div className="flex items-center gap-3 xl:gap-5 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-2.5 group shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] focus-visible:ring-offset-2"
            >
              <div className="relative flex h-9 w-9 items-center justify-center rounded-lg overflow-hidden shadow-sm bg-[#031426] border border-[#E1BFBB]/60 dark:border-[#26364A] shrink-0 transition-transform duration-200 group-hover:scale-[1.03]">
                <img
                  src="/icons/logo.png?v=2"
                  alt="Elite Classes Logo"
                  width={36}
                  height={36}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-headline text-[15px] sm:text-base font-bold tracking-tight text-[#0B1C30] dark:text-[#D3E4FE] whitespace-nowrap">
                  {APP_CONFIG.name}
                </span>
                <span className="text-[10px] font-medium text-[#59413E] dark:text-[#E1BFBB]/75 whitespace-nowrap">
                  Powered by {APP_CONFIG.creator}
                </span>
              </div>
            </Link>

            {/* Desktop Navigation (strictly single-line, calibrated to fit cleanly at 1280px+) */}
            <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-0.5 xl:gap-1">
              {user ? (
                isAdmin ? (
                  <>
                    <Link
                      to="/admin"
                      aria-current={isActive('/admin') ? 'page' : undefined}
                      className={navLinkClass('/admin')}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Admin</span>
                    </Link>
                    <Link
                      to="/admin/exams"
                      aria-current={isActive('/admin/exams') ? 'page' : undefined}
                      className={navLinkClass('/admin/exams')}
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Exams</span>
                    </Link>
                    <Link
                      to="/admin/notifications"
                      aria-current={isActive('/admin/notifications') ? 'page' : undefined}
                      className={navLinkClass('/admin/notifications')}
                    >
                      <Radio className="h-3.5 w-3.5 shrink-0 text-[#006399] dark:text-[#94CCFF]" aria-hidden="true" />
                      <span>Alerts</span>
                    </Link>
                    <Link
                      to="/admin/questions"
                      aria-current={isActive('/admin/questions') ? 'page' : undefined}
                      className={navLinkClass('/admin/questions')}
                    >
                      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Questions</span>
                    </Link>
                    <Link
                      to="/admin/results"
                      aria-current={isActive('/admin/results') ? 'page' : undefined}
                      className={navLinkClass('/admin/results')}
                    >
                      <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Results</span>
                    </Link>
                    <Link
                      to="/leaderboard"
                      aria-current={isActive('/leaderboard') ? 'page' : undefined}
                      className={navLinkClass('/leaderboard')}
                    >
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Leaderboard</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/dashboard"
                      aria-current={isActive('/dashboard') ? 'page' : undefined}
                      className={navLinkClass('/dashboard')}
                    >
                      <LayoutDashboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      to="/leaderboard"
                      aria-current={isActive('/leaderboard') ? 'page' : undefined}
                      className={navLinkClass('/leaderboard')}
                    >
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                      <span>Leaderboard</span>
                    </Link>
                    <Link
                      to="/analytics"
                      aria-current={isActive('/analytics') ? 'page' : undefined}
                      className={navLinkClass('/analytics')}
                    >
                      <BarChart2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Analytics</span>
                    </Link>
                  </>
                )
              ) : (
                <>
                  <Link
                    to="/"
                    aria-current={isActive('/') ? 'page' : undefined}
                    className={navLinkClass('/')}
                  >
                    Home
                  </Link>
                  <a
                    href="/#what-we-provide"
                    className="inline-flex h-9 items-center px-3 rounded-lg text-xs font-semibold text-[#59413E] hover:bg-[#EFF4FF] hover:text-[#0B1C30] dark:text-[#D3E4FE]/80 dark:hover:bg-[#1B2B3F] dark:hover:text-[#D3E4FE] whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399]"
                  >
                    Classes 4th–10th
                  </a>
                  <Link
                    to="/portfolio"
                    className="inline-flex h-9 items-center px-3 rounded-lg text-xs font-semibold text-[#59413E] hover:bg-[#EFF4FF] hover:text-[#0B1C30] dark:text-[#D3E4FE]/80 dark:hover:bg-[#1B2B3F] dark:hover:text-[#D3E4FE] whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399]"
                  >
                    About Teacher
                  </Link>
                </>
              )}
            </nav>
          </div>

          {/* Right side Actions (standardized h-9 controls) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {user && (
              <a
                href={`https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent('Hello Sir Vinay, I am a student on Elite_Classes and need assistance.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden 2xl:inline-flex h-9 items-center gap-1.5 px-3 rounded-lg border border-emerald-200 bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0] dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300 dark:hover:bg-emerald-900/70 text-xs font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 active:scale-[0.97]"
                title="Contact Teacher on WhatsApp"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={openInstallModal}
                className="inline-flex h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-lg bg-[#006399] hover:bg-[#00527F] text-white font-semibold text-xs whitespace-nowrap shadow-sm border border-[#004A73]/30 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] focus-visible:ring-offset-2 active:scale-[0.97]"
                title="Install Elite Classes App on your smartphone"
              >
                <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            <NotificationBell />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="group inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] text-[#59413E] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] hover:border-[#C9A8A4] dark:hover:bg-[#1B2B3F] dark:hover:border-[#3A4F68] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] active:scale-[0.95] shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12" aria-hidden="true" />
              )}
            </button>

            {user ? (
              <div className={`${isAdmin ? 'hidden sm:flex' : 'hidden lg:flex'} items-center gap-2 pl-2 border-l border-[#E1BFBB]/70 dark:border-[#26364A]`}>
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="flex h-9 items-center gap-2 rounded-lg px-1.5 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] transition-all duration-200 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] active:scale-[0.98]"
                  title="Edit profile & upload photo"
                >
                  <UserAvatar
                    name={profile?.full_name || user.email}
                    avatarUrl={profile?.avatar_url}
                    size="sm"
                  />
                  <div className="hidden xl:flex flex-col leading-tight max-w-[130px]">
                    <span className="text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] truncate">
                      {profile?.full_name || user.email?.split('@')[0]}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-[#59413E] dark:text-[#E1BFBB]/75 whitespace-nowrap">
                      {isAdmin ? 'Teacher / Admin' : `Class ${profile?.class || ''}`}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E1BFBB] dark:border-[#59413E] bg-white dark:bg-[#102034] px-2.5 sm:px-3 text-xs font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6] hover:border-[#E09E97] hover:text-[#93000A] dark:hover:bg-[#93000A]/40 transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BA1A1A] active:scale-[0.97]"
                  title="Log out"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-9 items-center rounded-lg border border-transparent px-3 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] hover:border-[#E1BFBB]/70 dark:hover:bg-[#1B2B3F] whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] active:scale-[0.97]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex h-9 items-center rounded-lg bg-[#760009] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#991B1B] whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009] focus-visible:ring-offset-2 active:scale-[0.97]"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Mobile hamburger menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E1BFBB]/80 dark:border-[#26364A] bg-white dark:bg-[#102034] text-[#59413E] hover:bg-[#EFF4FF] dark:text-[#D3E4FE] dark:hover:bg-[#1B2B3F] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006399] active:scale-[0.95]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="drawer-enter lg:hidden border-t border-[#E1BFBB]/80 dark:border-[#26364A] bg-white/[0.98] dark:bg-[#0B1C30]/[0.98] backdrop-blur-xl shadow-lg px-4 pt-3 pb-4 space-y-1">
            {user && (
              <div className="mb-3 space-y-2">
                <div className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[#EFF4FF] dark:bg-[#102034] border border-[#E1BFBB]/60 dark:border-[#26364A]">
                  <UserAvatar
                    name={profile?.full_name || user.email}
                    avatarUrl={profile?.avatar_url}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#0B1C30] dark:text-[#D3E4FE] truncate">
                      {profile?.full_name || user.email?.split('@')[0]}
                    </p>
                    <p className="text-[11px] text-[#59413E] dark:text-[#E1BFBB]/75 font-medium">
                      {isAdmin ? 'Teacher / Admin' : `Class ${profile?.class}`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-[#760009] dark:text-[#FFB4AC] bg-[#FEDAD6]/40 dark:bg-[#93000A]/25 hover:bg-[#FEDAD6]/70 dark:hover:bg-[#93000A]/40 transition-colors"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  <span>Edit Profile &amp; Photo</span>
                </button>
              </div>
            )}

            {!isInstalled && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openInstallModal();
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#006399] text-white font-semibold text-xs mb-2"
              >
                <Smartphone className="h-4 w-4" />
                <span>Install Elite Classes App</span>
              </button>
            )}

            {user ? (
              <>
                {isAdmin ? (
                  <>
                    <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Admin Dashboard
                    </Link>
                    <Link to="/admin/exams" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Manage Exams
                    </Link>
                    <Link to="/admin/notifications" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#006399] dark:text-[#94CCFF] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Send Notifications
                    </Link>
                    <Link to="/admin/questions" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Question Bank
                    </Link>
                    <Link to="/admin/students" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Student Accounts
                    </Link>
                    <Link to="/admin/results" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Results &amp; Scores
                    </Link>
                    <Link to="/leaderboard" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-amber-700 dark:text-amber-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Student XP Leaderboard
                    </Link>
                    <Link to="/admin/suspicious" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#B45309] dark:text-amber-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Suspicious Activity
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Student Dashboard
                    </Link>
                    <Link to="/leaderboard" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-amber-700 dark:text-amber-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      Student XP Leaderboard
                    </Link>
                    <Link to="/analytics" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]">
                      My Performance
                    </Link>
                  </>
                )}
                <a
                  href={`https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent('Hello Sir Vinay, I need help.')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#15803D] dark:text-emerald-400"
                >
                  WhatsApp Teacher
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#BA1A1A] dark:text-[#FFB4AB] hover:bg-[#FFDAD6] dark:hover:bg-[#93000A]/30"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-[#0B1C30] dark:text-[#D3E4FE]">
                  Home
                </Link>
                <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#760009] dark:text-[#FFB4AC]">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-semibold text-[#006399] dark:text-[#94CCFF]">
                  Create Account
                </Link>
              </>
            )}
          </div>
        )}
      </header>
      {/* Spacer for fixed top navbar so page content never sits behind header */}
      <div className="h-16 shrink-0" aria-hidden="true" />

      <EditProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </>
  );
};
