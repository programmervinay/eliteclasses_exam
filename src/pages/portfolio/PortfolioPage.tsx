import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Copy,
  Mail,
  MessageSquare,
  GraduationCap,
  Menu,
  X,
  ExternalLink,
  Printer,
  Layers,
  ShieldCheck,
  Zap,
  Smartphone,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import { APP_CONFIG, supabase } from '../../lib/supabase';
import { Reveal } from '../../components/common/Reveal';

/**
 * Editable portfolio identity config.
 * Update links, email, or role preferences in this single object.
 */
const PORTFOLIO_CONFIG = {
  name: APP_CONFIG.creator || 'Vinay Prajapati',
  role: 'Full-Stack Developer & Educator',
  institution: 'IIT Madras',
  credential: 'IITian · IIT Madras',
  email: 'gitwala.vinay@gmail.com',
  whatsapp: APP_CONFIG.adminWhatsApp || '8081788927',
  githubUrl: 'https://github.com/programmervinay',
  repoName: 'eliteclasses_exam',
  openTo: [
    'Full-Stack Software Engineer',
    'Frontend Engineer (React / TypeScript)',
    'EdTech Product Engineer',
    'Technical Educator & Curriculum Lead',
  ],
};

interface PortfolioStats {
  students: number;
  exams: number;
  questions: number;
  results: number;
}

const VERIFIED_BASELINE_STATS: PortfolioStats = {
  students: 12,
  exams: 38,
  questions: 625,
  results: 32,
};

interface DecisionCase {
  id: string;
  label: string;
  title: string;
  modulePath: string;
  problem: string;
  decision: string;
  effect: string;
  snippet: string;
}

const ENGINEERING_DECISIONS: DecisionCase[] = [
  {
    id: 'waterfall',
    label: 'Loading Speed',
    title: 'Removing a 6-step sequential waterfall on StudentDashboard',
    modulePath: 'src/pages/student/StudentDashboard.tsx',
    problem:
      'Repeat visits waited on serverless cold starts and chained database queries before showing available exams, causing slow perceived load on mobile networks.',
    decision:
      'Switched to instant sessionStorage stale-while-revalidate hydration followed by a single parallel Promise.all round-trip directly against Supabase, trimming query projections and deferring background cleanup.',
    effect:
      'Repeat dashboard visits render cached data immediately while refreshing live exam status, attempts, and results in one parallel network cycle.',
    snippet: `const [exams, subjects, attempts, results] =
  await Promise.all([
    examsPromise,
    subjectsPromise,
    attemptsPromise,
    resultsPromise,
  ]);`,
  },
  {
    id: 'rls-cache',
    label: 'RLS-Safe Caching',
    title: 'Fixing empty cached responses under PostgreSQL Row-Level Security',
    modulePath: 'api/cache/exams.js',
    problem:
      'A caching API endpoint queried RLS-protected exams and subjects tables using an unauthenticated anon client, caching empty arrays ({ exams: [], subjects: [] }) as HTTP 200.',
    decision:
      'Required Authorization: Bearer <token>, instantiated a per-request JWT-scoped Supabase client, verified profile class & blocked status, bumped cache keys to v2, enforced Cache-Control: private, and skipped caching empty payloads.',
    effect:
      'Eliminated silent missing-exam failures while maintaining tenant-isolated Redis/memory caching and safe cache invalidation across Class 4th–10th.',
    snippet: `if (!token)
  return res.status(401).json({ error: 'Unauthorized' });

const scopedClient = createClient(url, anonKey, {
  global: {
    headers: { Authorization: \`Bearer \${token}\` },
  },
});`,
  },
  {
    id: 'otp-auth',
    label: 'Secure Recovery',
    title: 'In-app 6-digit email OTP recovery without leaking user rows',
    modulePath: 'src/context/AuthContext.tsx',
    problem:
      'Password reset emails triggered even for unregistered addresses, giving poor UX and consuming transactional SMTP quota without clear user feedback.',
    decision:
      'Added a SECURITY DEFINER Postgres RPC (check_email_exists) returning strictly a boolean before invoking resetPasswordForEmail, paired with an in-app 3-step 6-digit OTP verification screen.',
    effect:
      'Unregistered emails immediately display "User not found" without exposing profile data, while legitimate users complete recovery cleanly inside the app.',
    snippet: `const { data: exists } = await supabase.rpc(
  'check_email_exists',
  { p_email: normalizedEmail }
);
if (!exists) return { error: 'User not found' };`,
  },
];

type ModuleCategory = 'all' | 'frontend' | 'backend' | 'ops';

interface ModuleIndexItem {
  name: string;
  category: Exclude<ModuleCategory, 'all'>;
  categoryLabel: string;
  stack: string;
  summary: string;
  path: string;
}

const MODULE_INDEX: ModuleIndexItem[] = [
  {
    name: 'Examination Session & Timer Engine',
    category: 'frontend',
    categoryLabel: 'Frontend',
    stack: 'React 19 · TypeScript',
    summary: 'Timed/untimed flows, navigation locks, fullscreen proctoring, dynamic student watermarking.',
    path: 'src/pages/student/ExamSessionPage.tsx',
  },
  {
    name: 'Scheduled Exams Directory',
    category: 'frontend',
    categoryLabel: 'Frontend',
    stack: 'React Router 7 · Tailwind',
    summary: 'Dedicated /upcoming-exams view grouping scheduled tests by subject with collapsible expanders & 30s ticker.',
    path: 'src/pages/student/UpcomingExamsPage.tsx',
  },
  {
    name: 'Teacher Command Console',
    category: 'frontend',
    categoryLabel: 'Frontend',
    stack: 'React · Supabase',
    summary: 'Exam builder with IST publish scheduling, question bank bulk import, leaderboard, and suspicious-event logs.',
    path: 'src/pages/admin/',
  },
  {
    name: 'Canvas Profile Photo Cropper',
    category: 'frontend',
    categoryLabel: 'Frontend',
    stack: 'HTML5 Canvas · TypeScript',
    summary: 'Client-side square face-crop tool before upload to preserve crisp framing across avatars.',
    path: 'src/components/student/EditProfileModal.tsx',
  },
  {
    name: 'JWT-Scoped Exam & Leaderboard Cache',
    category: 'backend',
    categoryLabel: 'Backend & Security',
    stack: 'Vercel Functions · Upstash Redis',
    summary: 'Per-request authenticated caching with memory fallback and scoped invalidation endpoints.',
    path: 'api/cache/',
  },
  {
    name: 'Secure Session Cookies & Guards',
    category: 'backend',
    categoryLabel: 'Backend & Security',
    stack: 'Node Serverless · Security Utils',
    summary: 'Cookie configuration, input/class filter sanitization, and parameterized query helpers.',
    path: 'api/_lib/',
  },
  {
    name: 'Email OTP Password Reset',
    category: 'backend',
    categoryLabel: 'Backend & Security',
    stack: 'Supabase Auth · Postgres RPC',
    summary: 'Boolean existence check RPC, 6-digit OTP verification, and recovery-link fallback.',
    path: 'src/pages/auth/ResetPasswordPage.tsx',
  },
  {
    name: 'Web Push Notifications Pipeline',
    category: 'ops',
    categoryLabel: 'Delivery & Ops',
    stack: 'web-push · Service Worker',
    summary: 'VAPID push delivery to installed PWAs even when students are signed out or app is closed.',
    path: 'api/send-push.js',
  },
  {
    name: 'PWA & Automated Storage Hygiene',
    category: 'ops',
    categoryLabel: 'Delivery & Ops',
    stack: 'Manifest · SW · SQL Cleanup',
    summary: 'Installable Android 16-ready PWA, custom app icons, and daily-quest cleanup after reattempts.',
    path: 'public/sw.js',
  },
];

const TECH_GROUPS = [
  {
    label: 'Frontend',
    items: 'React 19, TypeScript, Vite, Tailwind CSS, React Router 7, HTML5 Canvas API, Responsive Systems',
  },
  {
    label: 'Backend & Data',
    items: 'Supabase (PostgreSQL, Auth, RLS, RPC), Vercel Serverless Functions, REST APIs, SQL Auditing',
  },
  {
    label: 'Security & Speed',
    items: 'Upstash Redis Caching, JWT-Scoped Clients, Secure Cookies, Input Sanitization, SWR Caching',
  },
  {
    label: 'Delivery & Ops',
    items: 'PWA / Service Workers, Web Push (VAPID), Email OTP / SMTP, Git & GitHub, Vercel CI/CD',
  },
];

const CAPSTONE_WALKTHROUGH = [
  {
    step: '01',
    icon: Layers,
    title: 'Structured Examination Engine',
    body: 'Supports Classes 4th–10th across Mathematics, Science, English, Social Science, Hindi, and Computer — with Daily Bites, Major Exams, IST publish scheduling, attempt caps, and detailed post-test explanations.',
  },
  {
    step: '02',
    icon: ShieldCheck,
    title: 'Proctoring & Score Integrity',
    body: 'Enforces fullscreen focus, logs tab-switch and blur events to teacher review dashboards, stamps student watermarks across active sessions, and backs every scorecard with verifiable SQL-audited answer keys.',
  },
  {
    step: '03',
    icon: Zap,
    title: 'Performance, Caching & Auth',
    body: 'Pairs instant sessionStorage hydration and parallel Supabase queries with Upstash Redis endpoints, strict JWT-scoped reads under RLS, secure cookies, and in-app 6-digit email OTP password recovery.',
  },
  {
    step: '04',
    icon: Smartphone,
    title: 'Installable PWA & Communication',
    body: 'Ships as an installable Progressive Web App with VAPID Web Push notifications, responsive mobile-first layouts, WhatsApp scorecard sharing, and time-boxed promotional banner queues.',
  },
];

const CREATIVE_GALLERY = [
  {
    src: '/images/class10-mega-practice-series.jpg',
    title: 'Class 10th Mega Practice Series Poster',
    meta: 'Visual campaign · 20 scheduled Maths & Science tests starting 1 Jan 2027',
  },
  {
    src: '/images/happy-new-year-2027.jpg?v=2',
    title: 'New Year 2027 Student Greeting Poster',
    meta: 'Auto-expiring popup campaign · Displayed across Classes 4th–10th through 1 Jan 2027',
  },
];

const NAV_LINKS = [
  { id: 'work', href: '#work', label: 'Work' },
  { id: 'decisions', href: '#decisions', label: 'Decisions' },
  { id: 'index', href: '#index', label: 'Index' },
  { id: 'education', href: '#education', label: 'Education' },
  { id: 'contact', href: '#contact', label: 'Contact' },
];

const GitHubIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

export const PortfolioPage: React.FC = () => {
  const [stats, setStats] = useState<PortfolioStats>(VERIFIED_BASELINE_STATS);
  const [activeDecisionId, setActiveDecisionId] = useState<string>(ENGINEERING_DECISIONS[0].id);
  const [selectedCategory, setSelectedCategory] = useState<ModuleCategory>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; meta: string } | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('work');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [supportsNativeScrollTimeline] = useState<boolean>(() => {
    if (typeof CSS === 'undefined' || !CSS.supports) return false;
    return CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
  });

  // Refs for smooth sliding active underline in the fixed desktop navbar
  const navListRef = useRef<HTMLDivElement | null>(null);
  const navLinkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{ left: number; width: number; opacity: number }>({
    left: 0,
    width: 0,
    opacity: 0,
  });

  const activeDecision =
    ENGINEERING_DECISIONS.find((d) => d.id === activeDecisionId) || ENGINEERING_DECISIONS[0];

  const filteredModules =
    selectedCategory === 'all'
      ? MODULE_INDEX
      : MODULE_INDEX.filter((item) => item.category === selectedCategory);

  const whatsappUrl = `https://wa.me/91${PORTFOLIO_CONFIG.whatsapp}?text=${encodeURIComponent(
    `Hello ${PORTFOLIO_CONFIG.name}, I saw your portfolio via Elite_Classes and would like to connect regarding an opportunity.`
  )}`;

  // Update page title cleanly while viewing the standalone portfolio
  useEffect(() => {
    const prevTitle = document.title;
    document.title = `${PORTFOLIO_CONFIG.name} — ${PORTFOLIO_CONFIG.role} | ${PORTFOLIO_CONFIG.institution}`;
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Scroll state elevation + fallback progress bar for browsers without CSS scroll-timeline
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 10);
      if (!supportsNativeScrollTimeline) {
        const doc = document.documentElement;
        const total = doc.scrollHeight - doc.clientHeight;
        setScrollProgress(total > 0 ? Math.min(100, Math.max(0, (y / total) * 100)) : 0);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [supportsNativeScrollTimeline]);

  // Live scroll-spy for fixed navbar active indicator
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = NAV_LINKS.map((link) => document.getElementById(link.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Measure active link rect for silky sliding underline indicator
  useEffect(() => {
    const updateIndicator = () => {
      const activeEl = navLinkRefs.current[activeSection];
      const container = navListRef.current;
      if (!activeEl || !container) return;
      setIndicatorStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        opacity: 1,
      });
    };
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeSection]);

  // Refresh public counts safely without blocking initial render
  useEffect(() => {
    let active = true;
    const loadCounts = async () => {
      try {
        const [studentsRes, examsRes, questionsRes, resultsRes] = await Promise.all([
          supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
          supabase
            .from('exams')
            .select('id', { count: 'exact', head: true })
            .in('status', ['published', 'scheduled', 'completed']),
          supabase.from('questions').select('id', { count: 'exact', head: true }),
          supabase.from('results').select('id', { count: 'exact', head: true }),
        ]);

        if (!active) return;
        setStats((prev) => ({
          students: typeof studentsRes.count === 'number' && studentsRes.count > 0 ? studentsRes.count : prev.students,
          exams: typeof examsRes.count === 'number' && examsRes.count > 0 ? examsRes.count : prev.exams,
          questions: typeof questionsRes.count === 'number' && questionsRes.count > 0 ? questionsRes.count : prev.questions,
          results: typeof resultsRes.count === 'number' && resultsRes.count > 0 ? resultsRes.count : prev.results,
        }));
      } catch {
        // Keep verified baseline snapshot
      }
    };
    loadCounts();
    return () => {
      active = false;
    };
  }, []);

  // Close menus/lightbox on Escape and lock body scroll while lightbox is open
  useEffect(() => {
    if (lightboxImage) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setLightboxImage(null);
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', onKeyDown);
      };
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PORTFOLIO_CONFIG.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = `mailto:${PORTFOLIO_CONFIG.email}`;
    }
  };

  return (
    <div
      className="min-h-screen bg-[#FAFAFA] text-[#09090B] selection:bg-[#2563EB]/15 selection:text-[#09090B]"
      style={{ fontFamily: "'Figtree', 'Inter', system-ui, sans-serif" }}
    >
      {/* Top Scroll Progress Line (native CSS scroll-timeline with JS fallback) */}
      <div
        aria-hidden="true"
        className={`print:hidden fixed top-0 left-0 right-0 z-[60] h-[2px] bg-[#2563EB] ${
          supportsNativeScrollTimeline ? 'scroll-progress-native' : 'origin-left transition-transform duration-75'
        }`}
        style={supportsNativeScrollTimeline ? undefined : { transform: `scaleX(${scrollProgress / 100})` }}
      />

      {/* TRUE FIXED Standalone Portfolio Header (pinned on desktop & mobile, frosted glass on scroll) */}
      <header
        className={`print:hidden fixed top-0 left-0 right-0 z-50 w-full border-b transition-all duration-300 ${
          isScrolled
            ? 'bg-white/[0.88] backdrop-blur-xl border-[#E4E4E7] shadow-[0_1px_0_rgba(9,9,11,0.04),0_12px_32px_-16px_rgba(9,9,11,0.14)]'
            : 'bg-white/[0.98] backdrop-blur-md border-[#E4E4E7]/70'
        }`}
      >
        <div className="mx-auto max-w-[1360px] h-16 px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-4">
          {/* Brand Wordmark (outside menu) */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.025em] text-[#09090B] hover:opacity-75 transition-opacity whitespace-nowrap rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2"
            style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
          >
            <span className="h-2 w-2 rounded-full bg-[#2563EB] shrink-0" aria-hidden="true" />
            <span>{PORTFOLIO_CONFIG.name}</span>
          </a>

          {/* Desktop Navigation with Smooth Sliding Scroll-Spy Underline */}
          <nav aria-label="Portfolio sections" className="hidden md:flex items-center gap-6">
            <div ref={navListRef} className="relative flex items-center gap-1">
              {NAV_LINKS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    ref={(el) => {
                      navLinkRefs.current[item.id] = el;
                    }}
                    href={item.href}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => setActiveSection(item.id)}
                    className={`px-3 py-2 rounded-lg text-[14px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                      isActive ? 'text-[#09090B]' : 'text-[#52525B] hover:text-[#09090B]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
              {/* Sliding active indicator */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-[1px] h-[2px] rounded-full bg-[#2563EB] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  left: `${indicatorStyle.left + 12}px`,
                  width: `${Math.max(0, indicatorStyle.width - 24)}px`,
                  opacity: indicatorStyle.opacity,
                }}
              />
            </div>

            <Link
              to="/"
              className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-[#18181B] hover:bg-[#27272A] border border-[#18181B] text-white px-4 text-[13px] font-semibold shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.97] whitespace-nowrap"
            >
              <span>Elite_Classes</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="portfolio-mobile-menu"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4D4D8] bg-white text-[#09090B] hover:bg-[#F4F4F5] hover:border-[#A1A1AA] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] active:scale-[0.95]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="portfolio-mobile-menu"
            aria-label="Mobile portfolio navigation"
            className="drawer-enter md:hidden border-t border-[#E4E4E7] bg-white/[0.98] backdrop-blur-xl shadow-lg px-5 py-4 space-y-1"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => {
                  setActiveSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center justify-between py-2.5 px-2 rounded-lg text-[15px] font-medium border-b border-[#F4F4F5] last:border-b-0 transition-colors ${
                  activeSection === item.id ? 'text-[#2563EB] bg-[#EFF6FF]/70' : 'text-[#18181B] hover:bg-[#F4F4F5]'
                }`}
              >
                <span>{item.label}</span>
                <ArrowRight className="h-4 w-4 opacity-50" aria-hidden="true" />
              </a>
            ))}
            <div className="pt-3">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="group w-full inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white px-4 text-sm font-semibold transition-all active:scale-[0.98]"
              >
                <span>Back to Elite_Classes</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </Link>
            </div>
          </nav>
        )}
      </header>

      {/* Main Content offset cleanly for fixed header (h-16) */}
      <main id="top" className="pt-16">
        {/* 1. Opening Hero ("feature" layout — crisp white canvas, staggered rise-in) */}
        <section className="w-full bg-[#FFFFFF] border-b border-[#E4E4E7]">
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 pt-10 sm:pt-14 pb-12 sm:pb-16 lg:py-0 grid grid-cols-1 lg:grid-cols-12 lg:min-h-[620px] items-stretch gap-10 lg:gap-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center lg:py-16">
              <p
                style={{ '--hero-delay': '40ms' } as React.CSSProperties}
                className="hero-stagger inline-flex items-center gap-2 self-start rounded-full border border-[#DBEAFE] bg-[#EFF6FF] px-3.5 py-1.5 text-[13px] font-medium text-[#1D4ED8] mb-5"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
                <span>{PORTFOLIO_CONFIG.role} · {PORTFOLIO_CONFIG.institution}</span>
              </p>

              <h1
                style={{ '--hero-delay': '110ms', fontFamily: "'Archivo', 'Figtree', sans-serif" } as React.CSSProperties}
                className="hero-stagger text-[44px] sm:text-[60px] lg:text-[68px] font-semibold tracking-[-0.035em] leading-[1.02] text-[#09090B]"
              >
                Vinay Prajapati
              </h1>

              <p
                style={{ '--hero-delay': '180ms' } as React.CSSProperties}
                className="hero-stagger mt-6 text-[16px] sm:text-[18px] leading-[1.6] text-[#3F3F46] max-w-lg"
              >
                I design, build, and run production web software for real users. My flagship platform,{' '}
                <strong className="font-semibold text-[#09090B]">Elite_Classes</strong>, combines
                full-stack React and PostgreSQL engineering with practical classroom teaching.
              </p>

              <div
                style={{ '--hero-delay': '250ms' } as React.CSSProperties}
                className="hero-stagger mt-9 flex flex-wrap items-center gap-3.5"
              >
                <a
                  href="#work"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#18181B] hover:bg-[#27272A] border border-[#18181B] text-white px-7 text-[14px] font-semibold shadow-sm hover:shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98]"
                >
                  <span>Review the work</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                </a>
                <a
                  href="#contact"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] hover:border-[#71717A] text-[#09090B] px-7 text-[14px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98]"
                >
                  <span>Contact for roles</span>
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print:hidden inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] active:scale-[0.97]"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print profile</span>
                </button>
              </div>
            </div>

            {/* Right Feature Portrait Column */}
            <div
              style={{ '--hero-delay': '160ms' } as React.CSSProperties}
              className="hero-stagger lg:col-span-6 relative flex items-end"
            >
              <div className="relative w-full aspect-[4/5] sm:aspect-[16/11] lg:aspect-auto lg:h-[560px] lg:mt-10 overflow-hidden bg-[#18181B] border border-[#E4E4E7] shadow-[0_24px_60px_-24px_rgba(9,9,11,0.22)]">
                <img
                  src="/images/vinay-prajapati.jpg?v=2"
                  alt="Vinay Prajapati, Full-Stack Developer and IITian from IIT Madras"
                  width={860}
                  height={1147}
                  decoding="async"
                  className="h-full w-full object-cover object-[50%_18%] transition-transform duration-700 ease-out hover:scale-[1.02]"
                />
                {/* Crisp white corner step at bottom-left matching the feature draw */}
                <div className="hidden sm:block absolute bottom-0 left-0 bg-[#FFFFFF] border-t border-r border-[#E4E4E7] pt-3.5 pr-6 pb-2.5 pl-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#71717A]">
                    Currently running
                  </p>
                  <p className="text-[15px] font-semibold text-[#09090B]">
                    Elite_Classes · Classes 4th–10th
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Verified Baseline Metrics (live from Supabase — no inflated claims) */}
        <section aria-label="Live platform metrics" className="w-full bg-[#FAFAFA] border-b border-[#E4E4E7]">
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-12 sm:py-16">
            <Reveal className="grid grid-cols-2 lg:grid-cols-4 gap-y-8 gap-x-6 lg:divide-x lg:divide-[#E4E4E7]">
              <div className="lg:pr-8">
                <p
                  className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[#09090B] tabular-nums"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  {stats.exams}
                </p>
                <p className="mt-2.5 text-[14px] text-[#52525B]">
                  Published &amp; scheduled exams on Elite_Classes
                </p>
              </div>
              <div className="lg:px-8">
                <p
                  className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[#09090B] tabular-nums"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  {stats.questions}
                </p>
                <p className="mt-2.5 text-[14px] text-[#52525B]">
                  Authored questions with options &amp; explanations
                </p>
              </div>
              <div className="lg:px-8">
                <p
                  className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[#09090B] tabular-nums"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  {stats.students}
                </p>
                <p className="mt-2.5 text-[14px] text-[#52525B]">
                  Registered student accounts (Classes 4th–10th)
                </p>
              </div>
              <div className="lg:pl-8">
                <p
                  className="text-[36px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-none text-[#09090B] tabular-nums"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  {stats.results}
                </p>
                <p className="mt-2.5 text-[14px] text-[#52525B]">
                  Evaluated exam results with audit trails
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. Flagship Case Study — Overview & Visual */}
        <section id="work" className="scroll-mt-20 mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
          <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end mb-12">
            <div className="lg:col-span-7">
              <p className="text-[13px] font-semibold text-[#2563EB] mb-3">
                Flagship shipped product · Live in production
              </p>
              <h2
                className="text-[34px] sm:text-[46px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#09090B]"
                style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
              >
                Elite_Classes Examination Platform
              </h2>
            </div>
            <div className="lg:col-span-5 flex flex-col items-start gap-4">
              <p className="text-[15px] leading-[1.6] text-[#3F3F46]">
                End-to-end online assessment software built from scratch to replace paper-and-chat
                quizzes with structured scheduling, anti-cheat proctoring, automated scoring, and
                mobile push delivery.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/"
                  className="group inline-flex h-10 items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] hover:bg-[#DBEAFE] hover:border-[#93C5FD] px-4 text-[13px] font-semibold text-[#1D4ED8] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] active:scale-[0.97]"
                >
                  <span>Open live application</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>
                <a
                  href={PORTFOLIO_CONFIG.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D4D4D8] bg-white hover:bg-[#F4F4F5] hover:border-[#71717A] px-4 text-[13px] font-medium text-[#18181B] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] active:scale-[0.97]"
                >
                  <GitHubIcon className="h-4 w-4" />
                  <span>GitHub profile</span>
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal variant="scale" delay={90}>
            <div className="group w-full overflow-hidden bg-[#0F1012] border border-[#E4E4E7] aspect-[16/9] shadow-[0_24px_60px_-28px_rgba(9,9,11,0.28)]">
              <img
                src="/images/editorial-workspace.jpg"
                alt="Elite_Classes examination workspace running live analytics and scheduling"
                width={1280}
                height={714}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
            </div>
            <p className="mt-3 text-[13px] text-[#52525B]">
              Role: Sole designer, full-stack engineer, database architect, and subject-matter teacher.
              Deployed on Vercel with Supabase PostgreSQL backend.
            </p>
          </Reveal>
        </section>

        {/* 4. Sequence — Complete System Walkthrough */}
        <section className="w-full bg-[#FFFFFF] border-y border-[#E4E4E7]">
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
            <Reveal className="max-w-2xl mb-12">
              <h2
                className="text-[28px] sm:text-[38px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#09090B]"
                style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
              >
                How the platform works end to end
              </h2>
              <p className="mt-3 text-[15px] leading-[1.6] text-[#52525B]">
                Every stage — from authoring a question bank to delivering a verified scorecard on a
                student&apos;s phone — was engineered as one coherent product.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
              {CAPSTONE_WALKTHROUGH.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.step} delay={idx * 70}>
                    <article className="group h-full pt-6 border-t border-[#E4E4E7] hover:border-[#2563EB] transition-colors duration-300 flex flex-col items-start">
                      <div className="flex items-center gap-3 mb-4 text-[#09090B]">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] text-[#2563EB] transition-colors duration-200 group-hover:bg-[#EFF6FF] group-hover:border-[#BFDBFE]">
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        <h3
                          className="text-[20px] font-semibold tracking-[-0.02em]"
                          style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                        >
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-[15px] leading-[1.65] text-[#3F3F46] max-w-xl">
                        {item.body}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Interactive Engineering Decisions ("Choice" — Try each decision and see its effect) */}
        <section id="decisions" className="scroll-mt-20 mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-[13px] font-semibold text-[#2563EB] mb-3">
                Engineering judgment
              </p>
              <h2
                className="text-[28px] sm:text-[38px] font-semibold tracking-[-0.025em] leading-[1.12] text-[#09090B]"
                style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
              >
                Real trade-offs shipped in production
              </h2>
            </div>

            {/* Interactive Decision Switcher (constant border prevents 1px layout shift) */}
            <div
              role="tablist"
              aria-label="Select an engineering decision"
              className="flex flex-wrap gap-2"
            >
              {ENGINEERING_DECISIONS.map((item) => {
                const selected = item.id === activeDecision.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`decision-panel-${item.id}`}
                    onClick={() => setActiveDecisionId(item.id)}
                    className={`h-10 px-4 rounded-full border text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.97] ${
                      selected
                        ? 'bg-[#18181B] border-[#18181B] text-white shadow-sm'
                        : 'bg-[#FFFFFF] border-[#D4D4D8] text-[#3F3F46] hover:border-[#18181B] hover:bg-[#F4F4F5] hover:text-[#09090B]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div
            key={activeDecision.id}
            id={`decision-panel-${activeDecision.id}`}
            role="tabpanel"
            className="panel-enter grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-[#FFFFFF] border border-[#D4D4D8]/80 shadow-[0_12px_36px_-24px_rgba(9,9,11,0.16)] p-6 sm:p-10"
          >
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="font-mono text-[12px] text-[#52525B] mb-2">
                  {activeDecision.modulePath}
                </p>
                <h3
                  className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#09090B]"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  {activeDecision.title}
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2 border-t border-[#F4F4F5]">
                <div>
                  <h4 className="text-[11px] font-bold text-[#71717A] uppercase tracking-[0.08em] mb-2">
                    Problem
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#27272A]">
                    {activeDecision.problem}
                  </p>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold text-[#2563EB] uppercase tracking-[0.08em] mb-2">
                    Decision
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#27272A]">
                    {activeDecision.decision}
                  </p>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold text-[#0F766E] uppercase tracking-[0.08em] mb-2">
                    Effect
                  </h4>
                  <p className="text-[14px] leading-[1.6] text-[#27272A]">
                    {activeDecision.effect}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-center bg-[#09090B] border border-[#27272A] text-[#E4E4E7] p-5 sm:p-6 min-w-0">
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#27272A]">
                <p className="font-mono text-[11px] text-[#A1A1AA]">Implementation excerpt</p>
                <span className="h-2 w-2 rounded-full bg-emerald-400/80" aria-hidden="true" />
              </div>
              <pre className="font-mono text-[12px] leading-[1.65] whitespace-pre-wrap break-words overflow-x-auto">
                <code>{activeDecision.snippet}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* 6. New Context — Dark Editorial Band (Educator Presence & Visual Campaigns) */}
        <section className="w-full bg-[#09090B] text-[#FAFAFA] py-16 sm:py-24 border-y border-[#18181B]">
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-16">
              <Reveal variant="scale" className="lg:col-span-5">
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#18181B] border border-[#27272A]">
                  <img
                    src="/images/vinay-educator.jpg"
                    alt="Vinay Prajapati, Educator and IIT Madras alumnus"
                    width={860}
                    height={1147}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover object-[50%_18%] transition-transform duration-700 ease-out hover:scale-[1.03]"
                  />
                </div>
              </Reveal>
              <Reveal delay={100} className="lg:col-span-7 flex flex-col items-start">
                <p className="text-[13px] font-semibold text-[#93C5FD] mb-3">
                  Builder who talks to users every day
                </p>
                <h2
                  className="text-[32px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.08] text-white max-w-xl"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  Shipping code directly alongside real students
                </h2>
                <p className="mt-5 text-[16px] leading-[1.65] text-[#D4D4D8] max-w-xl">
                  Because I teach Classes 4th through 10th myself, every feature request comes from
                  real classroom friction — missing push alerts on Android phones, slow mobile loads,
                  forgotten passwords, or parent scorecard verification on WhatsApp. I diagnose the
                  root cause in SQL and code, ship the fix, and verify it live the same day.
                </p>
                <p className="mt-5 text-[14px] text-[#A1A1AA] border-l-2 border-[#2563EB] pl-4">
                  Independently audited a disputed scorecard in PostgreSQL by re-grading all 20
                  submitted answers against authoritative answer keys, confirming the exact 12/20
                  portal score.
                </p>
              </Reveal>
            </div>

            {/* Shipped Visual Campaigns (click to inspect uncropped) */}
            <div className="pt-12 border-t border-[#27272A]">
              <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div>
                  <h3
                    className="text-[22px] sm:text-[26px] font-semibold text-white tracking-[-0.02em]"
                    style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                  >
                    Product communication &amp; campaign design
                  </h3>
                  <p className="mt-1 text-[14px] text-[#A1A1AA]">
                    In-app promotional banners built with custom typography, caching-safe URLs, and
                    time-boxed expiry queues. Select any poster to view full size.
                  </p>
                </div>
              </Reveal>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-10 max-w-3xl">
                {CREATIVE_GALLERY.map((item, idx) => (
                  <Reveal key={item.src} delay={idx * 90}>
                    <figure className="group">
                      <button
                        type="button"
                        onClick={() => setLightboxImage(item)}
                        className="relative block w-full overflow-hidden bg-[#18181B] border border-[#27272A] group-hover:border-[#52525B] transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] active:scale-[0.99]"
                      >
                        <img
                          src={item.src}
                          alt={item.title}
                          width={864}
                          height={1152}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-auto object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-white/15 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          <span>View full size</span>
                        </span>
                      </button>
                      <figcaption className="mt-3">
                        <p className="text-[14px] font-semibold text-white">{item.title}</p>
                        <p className="text-[13px] text-[#A1A1AA]">{item.meta}</p>
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Index — Browse Shipped Modules by Name & Layer */}
        <section id="index" className="scroll-mt-20 mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <h2
                className="text-[28px] sm:text-[38px] font-semibold tracking-[-0.025em] text-[#09090B]"
                style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
              >
                Shipped module index
              </h2>
              <p className="mt-2 text-[15px] text-[#52525B]">
                Verified components inside <span className="font-mono text-[13px] text-[#09090B]">{PORTFOLIO_CONFIG.repoName}</span>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter modules by layer">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'frontend', label: 'Frontend' },
                  { id: 'backend', label: 'Backend & Security' },
                  { id: 'ops', label: 'Delivery & Ops' },
                ] as { id: ModuleCategory; label: string }[]
              ).map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`h-9 px-3.5 rounded-full border text-[13px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.97] ${
                      active
                        ? 'bg-[#18181B] border-[#18181B] text-white shadow-sm'
                        : 'bg-white border-[#D4D4D8] text-[#3F3F46] hover:border-[#18181B] hover:bg-[#F4F4F5]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Desktop table view */}
          <div
            key={`table-${selectedCategory}`}
            className="panel-enter hidden md:block overflow-x-auto border-t-2 border-[#18181B]"
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4E4E7] text-[12px] font-semibold uppercase tracking-[0.06em] text-[#52525B]">
                  <th className="py-3.5 pr-4">Module</th>
                  <th className="py-3.5 px-4">Layer</th>
                  <th className="py-3.5 px-4">Stack</th>
                  <th className="py-3.5 pl-4">Source path</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {filteredModules.map((mod) => (
                  <tr key={mod.name} className="align-top hover:bg-[#FFFFFF] transition-colors duration-150">
                    <td className="py-4 pr-4">
                      <p className="text-[15px] font-semibold text-[#09090B]">{mod.name}</p>
                      <p className="mt-1 text-[13px] text-[#52525B] max-w-md leading-relaxed">
                        {mod.summary}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-[13px] font-medium text-[#27272A] whitespace-nowrap">
                      {mod.categoryLabel}
                    </td>
                    <td className="py-4 px-4 text-[13px] text-[#3F3F46] whitespace-nowrap">
                      {mod.stack}
                    </td>
                    <td className="py-4 pl-4 font-mono text-[12px] text-[#2563EB] whitespace-nowrap">
                      {mod.path}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked hairline list (zero horizontal overflow) */}
          <div
            key={`list-${selectedCategory}`}
            className="panel-enter md:hidden border-t-2 border-[#18181B] divide-y divide-[#E4E4E7]"
          >
            {filteredModules.map((mod) => (
              <article key={mod.name} className="py-4 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-[#09090B]">{mod.name}</h3>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#52525B]">
                    {mod.categoryLabel}
                  </span>
                </div>
                <p className="text-[13px] text-[#3F3F46] leading-relaxed">{mod.summary}</p>
                <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                  <span className="font-medium text-[#27272A]">{mod.stack}</span>
                  <span className="font-mono text-[#2563EB] break-all">{mod.path}</span>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 8. Education, Stack & Role Fit */}
        <section id="education" className="scroll-mt-20 w-full bg-[#FFFFFF] border-y border-[#E4E4E7]">
          <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Education & Experience */}
            <Reveal className="lg:col-span-5 space-y-8">
              <div>
                <h2
                  className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[#09090B]"
                  style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
                >
                  Background &amp; education
                </h2>
              </div>

              <div className="pt-6 border-t border-[#E4E4E7] flex items-start gap-4">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DBEAFE] bg-[#EFF6FF] text-[#2563EB]">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[17px] font-semibold text-[#09090B]">
                    Indian Institute of Technology (IIT) Madras
                  </h3>
                  <p className="text-[14px] text-[#52525B] mt-0.5">IITian</p>
                </div>
              </div>

              <div className="pt-6 border-t border-[#E4E4E7]">
                <h3 className="text-[17px] font-semibold text-[#09090B]">
                  Founder &amp; Lead Educator — Elite_Classes
                </h3>
                <p className="text-[14px] text-[#52525B] mt-0.5">
                  Classes 4th–10th · Mathematics, Science, Social Science, English, Hindi &amp; Computer
                </p>
                <p className="mt-3 text-[14px] leading-[1.65] text-[#3F3F46]">
                  Responsible for curriculum sequencing, daily test authoring, student mentorship,
                  and full technical ownership of the online examination platform.
                </p>
              </div>

              <div className="pt-6 border-t border-[#E4E4E7]">
                <h3 className="text-[14px] font-semibold text-[#09090B] mb-3">
                  Roles open to discuss
                </h3>
                <ul className="space-y-2 text-[14px] text-[#3F3F46]">
                  {PORTFOLIO_CONFIG.openTo.map((role) => (
                    <li key={role} className="flex items-center gap-2.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB] shrink-0" aria-hidden="true" />
                      <span>{role}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            {/* Technical Stack */}
            <Reveal delay={100} className="lg:col-span-7">
              <h2
                className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[#09090B] mb-8"
                style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
              >
                Technical stack
              </h2>
              <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                {TECH_GROUPS.map((group) => (
                  <div
                    key={group.label}
                    className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline hover:bg-[#FAFAFA] transition-colors duration-150 px-2 -mx-2 rounded-lg"
                  >
                    <h3 className="sm:col-span-4 text-[14px] font-semibold text-[#09090B]">
                      {group.label}
                    </h3>
                    <p className="sm:col-span-8 text-[15px] leading-[1.65] text-[#3F3F46]">
                      {group.items}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 9. Enquiry & Contact */}
        <section id="contact" className="scroll-mt-20 mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-20 sm:py-28">
          <Reveal className="max-w-3xl">
            <p className="text-[14px] font-semibold text-[#2563EB] mb-4">
              Available for interviews &amp; product collaborations
            </p>
            <h2
              className="text-[36px] sm:text-[54px] font-semibold tracking-[-0.035em] leading-[1.04] text-[#09090B]"
              style={{ fontFamily: "'Archivo', 'Figtree', sans-serif" }}
            >
              Let&apos;s build something dependable.
            </h2>
            <p className="mt-5 text-[16px] sm:text-[17px] leading-[1.6] text-[#3F3F46] max-w-xl">
              If your team is hiring a full-stack developer, frontend engineer, or technical educator
              who takes full ownership from database schema to live mobile user, reach out directly.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <a
                href={`mailto:${PORTFOLIO_CONFIG.email}?subject=${encodeURIComponent(
                  'Opportunity — Vinay Prajapati Portfolio'
                )}`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#18181B] hover:bg-[#27272A] border border-[#18181B] text-white px-7 text-[14px] font-semibold shadow-sm hover:shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                <span>{PORTFOLIO_CONFIG.email}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border px-5 text-[14px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98] ${
                  copiedEmail
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-[#D4D4D8] hover:border-[#71717A] hover:bg-[#F4F4F5] bg-[#FFFFFF] text-[#09090B]'
                }`}
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>Email copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy email</span>
                  </>
                )}
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#D4D4D8] hover:border-[#71717A] hover:bg-[#F4F4F5] bg-[#FFFFFF] text-[#09090B] px-6 text-[14px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <a
                href={PORTFOLIO_CONFIG.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#D4D4D8] hover:border-[#71717A] hover:bg-[#F4F4F5] bg-[#FFFFFF] text-[#09090B] px-6 text-[14px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <GitHubIcon className="h-4 w-4" />
                <span>GitHub</span>
              </a>
            </div>
          </Reveal>
        </section>
      </main>

      {/* Minimal Portfolio Footer */}
      <footer className="border-t border-[#E4E4E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-12 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[#52525B]">
          <div>
            <p className="font-semibold text-[#09090B]">
              {PORTFOLIO_CONFIG.name} · {PORTFOLIO_CONFIG.credential}
            </p>
            <p className="mt-0.5">© 2027 {PORTFOLIO_CONFIG.name}. Verified live platform metrics.</p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/"
              className="group inline-flex items-center gap-1 font-medium text-[#09090B] hover:text-[#2563EB] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <span>Visit Elite_Classes</span>
              <ExternalLink className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
            <a
              href="#top"
              className="group inline-flex items-center gap-1 hover:text-[#09090B] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <span>Top</span>
              <ChevronUp className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      {/* Smooth Animated Lightbox Modal for Campaign Posters */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          className="lightbox-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-8 bg-[#09090B]/[0.88] backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="lightbox-card relative max-w-[440px] w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close full image"
              className="absolute top-3 right-3 sm:-top-3.5 sm:-right-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#09090B] shadow-xl border border-[#E4E4E7] hover:bg-[#F4F4F5] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#93C5FD] active:scale-[0.95]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="w-full h-auto max-h-[82vh] object-contain bg-[#09090B] border border-white/15 shadow-2xl"
            />
            <p className="mt-3 text-center text-[13px] font-medium text-[#E4E4E7]">
              {lightboxImage.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
