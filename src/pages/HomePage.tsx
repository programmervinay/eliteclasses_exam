import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  BarChart3,
  Trophy,
  Clock,
  MessageSquare,
  Plus,
  GraduationCap,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { APP_CONFIG, supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Reveal } from '../components/common/Reveal';

interface PlatformStats {
  students: number;
  exams: number;
  questions: number;
  attempts: number;
}

const DEFAULT_STATS: PlatformStats = {
  students: 10,
  exams: 16,
  questions: 270,
  attempts: 23,
};

const FAQ_ITEMS = [
  {
    q: 'Is Elite_Classes completely free for students?',
    a: 'Yes. Registration, scheduled exams, daily practice bites, analytics, leaderboard rankings, and WhatsApp scorecards are 100% free with zero hidden charges.',
  },
  {
    q: 'Which classes and subjects are supported?',
    a: 'Dedicated examinations are available for Classes 4th through 10th covering Mathematics, Science, Social Science, English, Hindi, and Computer.',
  },
  {
    q: 'How does proctored anti-cheat monitoring work?',
    a: 'Active exam sessions enforce fullscreen focus, detect tab switches and window blurs, overlay dynamic student watermarking, and record events directly on the teacher portal.',
  },
  {
    q: 'What if a student forgets their password?',
    a: 'Tap "Forgot Password?" on the login screen, enter your registered email, and verify the 6-digit OTP sent to your inbox to create a new password directly inside the app.',
  },
  {
    q: 'Can scorecards be shared with parents and teachers?',
    a: 'Immediately after submission, students receive a detailed breakdown with teacher explanations and a one-click button to send their verified scorecard via WhatsApp.',
  },
];

const SUBJECT_STRIP = [
  'Mathematics',
  'Science',
  'English',
  'Social Science',
  'Hindi',
  'Computer',
];

export const HomePage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [stats, setStats] = useState<PlatformStats>(DEFAULT_STATS);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const whatsappUrl = `https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent(
    `Hello Sir ${APP_CONFIG.creator.split(' ')[0]}, I am interested in ${APP_CONFIG.name} batches.`
  )}`;

  // Lightly refresh student count from public profiles without blocking initial render
  useEffect(() => {
    let active = true;
    const loadStudentCount = async () => {
      try {
        const { count } = await supabase
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'student');
        if (active && typeof count === 'number' && count > 0) {
          setStats((prev) => ({ ...prev, students: count }));
        }
      } catch {
        // Keep initial verified fallback stats
      }
    };
    loadStudentCount();
    return () => {
      active = false;
    };
  }, []);

  const primaryCtaTo = user ? (isAdmin ? '/admin' : '/dashboard') : '/register';
  const primaryCtaLabel = user
    ? isAdmin
      ? 'Open Teacher Portal'
      : 'Open Student Portal'
    : 'Register as Student';

  return (
    <div className="flex flex-col bg-[#F4F2EE] text-[#141413] dark:bg-[#0D0D0C] dark:text-[#F4F2EE] transition-colors">
      {/* 1. Asymmetric Editorial Hero Section */}
      <section className="relative overflow-hidden bg-[#F4F2EE] dark:bg-[#0D0D0C]">
        <div className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[520px] lg:h-[620px] xl:h-[660px]">
          {/* Left Editorial Copy */}
          <div className="lg:col-span-6 flex flex-col justify-center px-5 sm:px-10 lg:px-16 py-12 sm:py-16 lg:py-12 z-10">
            <div
              style={{ '--hero-delay': '40ms' } as React.CSSProperties}
              className="hero-stagger inline-flex items-center gap-2 self-start mb-6 px-3.5 py-1.5 rounded-full border border-[#D8D4CC] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#171715] text-[11px] font-semibold tracking-wide text-[#57534E] dark:text-[#C8C3B8]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#760009] dark:bg-[#FF8A80]" />
              <span>Classes 4th–10th · IITian from IIT Madras</span>
            </div>

            <h1
              style={{ '--hero-delay': '110ms' } as React.CSSProperties}
              className="hero-stagger font-headline text-[40px] sm:text-[54px] lg:text-[62px] font-bold tracking-[-0.035em] leading-[1.03] text-[#141413] dark:text-[#FAF9F6] text-balance max-w-xl"
            >
              Better results for ambitious students
            </h1>

            <p
              style={{ '--hero-delay': '180ms' } as React.CSSProperties}
              className="hero-stagger mt-5 text-[15px] sm:text-[16px] leading-[1.6] text-[#5C5852] dark:text-[#B4AFA6] max-w-md"
            >
              We run structured online examinations, daily practice bites, and proctored assessments
              designed to turn everyday preparation into real academic confidence.
            </p>

            <div
              style={{ '--hero-delay': '240ms' } as React.CSSProperties}
              className="hero-stagger mt-8 flex flex-wrap items-center gap-3"
            >
              <Link
                to={primaryCtaTo}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#141413] hover:bg-[#2B2A28] dark:bg-[#F4F2EE] dark:hover:bg-white border border-[#141413] dark:border-[#F4F2EE] text-[#FAF9F6] dark:text-[#141413] px-7 text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009] focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
              <Link
                to={user ? '/leaderboard' : '/login'}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#C9C4BA] dark:border-[#34332F] bg-transparent hover:bg-[#EAE7E0] hover:border-[#A8A298] dark:hover:bg-[#1B1B18] text-[#141413] dark:text-[#F4F2EE] px-7 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009] focus-visible:ring-offset-2 active:scale-[0.98]"
              >
                <span>{user ? 'View Leaderboard' : 'Sign In'}</span>
              </Link>
            </div>

            {/* Quiet Editorial Subject Strip */}
            <div className="mt-12 pt-6 border-t border-[#DFDCD5] dark:border-[#242421] flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-semibold tracking-[0.08em] uppercase text-[#8A857C] dark:text-[#78746D]">
              {SUBJECT_STRIP.map((subject) => (
                <span key={subject}>{subject}</span>
              ))}
            </div>
          </div>

          {/* Right Sculpted Full-Height Portrait + Teacher Portfolio CTA Below Image */}
          <div className="lg:col-span-6 flex flex-col min-h-[420px] sm:min-h-[500px] lg:min-h-0 lg:overflow-hidden">
            <div className="relative flex-1 min-h-[360px] sm:min-h-[440px] lg:min-h-0 overflow-hidden">
              {/* Soft organic curve sweeping cleanly across the left edge of the portrait on desktop */}
              <svg
                aria-hidden="true"
                viewBox="0 0 120 600"
                preserveAspectRatio="none"
                className="hidden lg:block pointer-events-none absolute inset-y-0 left-[-1px] h-full w-24 xl:w-28 z-10 text-[#F4F2EE] dark:text-[#0D0D0C]"
              >
                <path
                  d="M0,0 L72,0 C14,190 128,360 18,600 L0,600 Z"
                  fill="currentColor"
                />
              </svg>
              <img
                src="/images/vinay-prajapati.jpg?v=2"
                alt={`${APP_CONFIG.creator}, Founder and Lead Educator of ${APP_CONFIG.name}`}
                width={860}
                height={1147}
                decoding="async"
                className="h-full w-full object-cover object-[50%_28%]"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#141413]/45 to-transparent lg:from-[#141413]/30" />
              {/* Discreet Founder Tag */}
              <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 rounded-full bg-[#141413]/80 backdrop-blur-md border border-white/15 px-4 py-1.5 text-white text-xs font-medium flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                <span>{APP_CONFIG.creator} · IITian, IIT Madras</span>
              </div>
            </div>

            {/* Button cleanly below the portrait to open Vinay Prajapati's Portfolio (secondary treatment so hero CTA leads) */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-8 lg:pl-12 lg:pr-10 py-3.5 bg-[#FAF9F6] dark:bg-[#141412] border-t border-[#DFDCD5] dark:border-[#242421]">
              <span className="text-xs font-medium text-[#5C5852] dark:text-[#B4AFA6]">
                Meet the founder &amp; lead educator
              </span>
              <Link
                to="/portfolio"
                className="group inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#C9C4BA] dark:border-[#3A3934] bg-[#FFFFFF] hover:bg-[#141413] hover:border-[#141413] hover:text-[#FAF9F6] dark:bg-[#1C1C19] dark:hover:bg-[#F4F2EE] dark:hover:border-[#F4F2EE] dark:hover:text-[#141413] text-[#141413] dark:text-[#FAF9F6] px-5 text-xs sm:text-[13px] font-semibold transition-all duration-200 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009] focus-visible:ring-offset-2 active:scale-[0.98] whitespace-nowrap"
              >
                <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>About the Teacher · View Portfolio</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Signature Matte Dark KPI Strip (Real Platform Numbers) */}
      <section className="w-full bg-[#141413] text-[#FAF9F6] border-y border-[#262522]">
        <div className="mx-auto max-w-[1440px] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#2C2B28]">
          <div className="px-6 sm:px-10 py-8 sm:py-10 flex flex-col items-center text-center">
            <span className="font-headline text-3xl sm:text-[42px] font-semibold tracking-tight tabular-nums leading-none">
              {stats.exams}+
            </span>
            <span className="mt-2.5 text-xs tracking-wide text-[#A6A199]">
              Published exams
            </span>
          </div>

          <div className="px-6 sm:px-10 py-8 sm:py-10 flex flex-col items-center text-center border-l border-[#2C2B28] lg:border-l-0">
            <span className="font-headline text-3xl sm:text-[42px] font-semibold tracking-tight tabular-nums leading-none">
              4th–10th
            </span>
            <span className="mt-2.5 text-xs tracking-wide text-[#A6A199]">
              Dedicated standards
            </span>
          </div>

          <div className="px-6 sm:px-10 py-8 sm:py-10 flex flex-col items-center text-center">
            <span className="font-headline text-3xl sm:text-[42px] font-semibold tracking-tight tabular-nums leading-none">
              {stats.questions}+
            </span>
            <span className="mt-2.5 text-xs tracking-wide text-[#A6A199]">
              Curated questions
            </span>
          </div>

          <div className="px-6 sm:px-10 py-8 sm:py-10 flex flex-col items-center text-center border-l border-[#2C2B28] lg:border-l-0">
            <span className="font-headline text-3xl sm:text-[42px] font-semibold tracking-tight tabular-nums leading-none">
              100%
            </span>
            <span className="mt-2.5 text-xs tracking-wide text-[#A6A199]">
              Free student access
            </span>
          </div>
        </div>
      </section>

      {/* 3. Editorial Showcase ("Turning practice into real outcomes") */}
      <section className="mx-auto max-w-[1440px] w-full px-5 sm:px-10 lg:px-16 py-16 sm:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 sm:mb-12">
          <h2 className="font-headline text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#141413] dark:text-[#FAF9F6] max-w-md">
            Turning practice into real outcomes
          </h2>
          <div className="flex flex-col items-start gap-3 max-w-sm">
            <p className="text-sm leading-relaxed text-[#5C5852] dark:text-[#B4AFA6]">
              We combine structured testing, calm distraction-free design, and instant teacher
              feedback so every student knows exactly where to improve.
            </p>
            <Link
              to={primaryCtaTo}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] dark:text-[#FAF9F6] hover:opacity-70 transition-opacity"
            >
              <span>Explore examination portal</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Showcase Card 1 — Editorial Workspace Photo */}
          <Link
            to={primaryCtaTo}
            className="group relative min-h-[240px] sm:min-h-0 sm:aspect-[16/10] w-full overflow-hidden rounded-[22px] border border-black/10 dark:border-white/10 bg-[#141413] shadow-sm hover:shadow-xl transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009]"
          >
            <img
              src="/images/editorial-workspace.jpg"
              alt="Elite_Classes distraction-free examination workspace and analytics"
              width={1280}
              height={714}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D0D0C]/90 via-[#0D0D0C]/30 to-transparent" />
            <div className="relative z-10 h-full flex items-end justify-between gap-4 p-5 sm:p-8 pt-24">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D8D4CC] mb-1.5">
                  Daily Bites &amp; Major Tests
                </p>
                <h3 className="font-headline text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  A focused portal built for real exams
                </h3>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>

          {/* Showcase Card 2 — Atmospheric Charcoal Scorecard Visual */}
          <Link
            to={user ? '/leaderboard' : '/register'}
            className="group relative min-h-[290px] sm:min-h-0 sm:aspect-[16/10] w-full overflow-hidden rounded-[22px] border border-black/10 dark:border-white/10 bg-[#141413] shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between gap-6 p-5 sm:p-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#760009]"
          >
            {/* Warm ambient horizon lighting */}
            <div className="pointer-events-none absolute -top-24 -right-20 h-72 w-72 rounded-full bg-[#B45309]/25 blur-3xl transition-transform duration-700 group-hover:scale-110" />
            <div className="pointer-events-none absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-[#760009]/35 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                backgroundSize: '42px 42px',
              }}
            />

            {/* Minimal glass scorecard preview */}
            <div className="relative z-10 w-full sm:max-w-sm rounded-2xl border border-white/15 bg-white/[0.07] backdrop-blur-md p-4 sm:p-5 text-white">
              <div className="flex items-center justify-between text-[11px] text-[#C8C3B8] mb-3">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Proctored Result</span>
                </span>
                <span className="font-mono text-emerald-300 font-semibold">VERIFIED</span>
              </div>
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="font-headline text-sm font-semibold">Performance Scorecard</p>
                  <p className="text-[11px] text-[#A6A199]">Instant XP &amp; WhatsApp Share</p>
                </div>
                <span className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-white shrink-0 whitespace-nowrap">
                  +50 XP
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-4/5 rounded-full bg-gradient-to-r from-[#F5B700] to-[#34D399]" />
              </div>
            </div>

            <div className="relative z-10 flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C8C3B8] mb-1.5">
                  Integrity &amp; Transparency
                </p>
                <h3 className="font-headline text-xl sm:text-2xl font-semibold text-white tracking-tight">
                  Verified scorecards delivered in one click
                </h3>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Minimalist 4-Card "What We Provide" Row */}
      <section
        id="what-we-provide"
        className="scroll-mt-20 mx-auto max-w-[1440px] w-full px-5 sm:px-10 lg:px-16 pb-16 sm:pb-24"
      >
        <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <h2 className="font-headline text-3xl sm:text-[38px] font-semibold tracking-[-0.03em] text-[#141413] dark:text-[#FAF9F6]">
            What we provide
          </h2>
          <p className="text-sm text-[#5C5852] dark:text-[#B4AFA6] max-w-sm leading-relaxed">
            End-to-end academic testing designed to build consistency, speed, and exam confidence.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              icon: Zap,
              title: 'Daily Bites',
              desc: 'Short daily practice sets that keep core concepts sharp without burning students out.',
            },
            {
              icon: Clock,
              title: 'Timed Major Exams',
              desc: 'Full-syllabus countdown tests with per-question timers and locked navigation modes.',
            },
            {
              icon: ShieldCheck,
              title: 'Anti-Cheat Engine',
              desc: 'Fullscreen checks, tab-switch logs, and dynamic student watermarks on every question.',
            },
            {
              icon: Trophy,
              title: 'Analytics & XP',
              desc: 'Subject-wise accuracy reviews, teacher explanations, and class-wise leaderboards.',
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delay={idx * 65}>
                <article className="group h-full rounded-[18px] border border-[#DFDCD5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#151513] p-6 sm:p-7 flex flex-col justify-between min-h-[210px] transition-all duration-200 hover:-translate-y-1 hover:border-[#BDB7AC] dark:hover:border-[#3D3C37] hover:shadow-md">
                  <div className="flex items-center justify-between mb-6">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFDCD5] dark:border-[#2D2C28] bg-[#F4F2EE] dark:bg-[#1C1C19] text-[#141413] dark:text-[#F4F2EE] transition-colors duration-200 group-hover:border-[#760009]/30">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <span className="text-[11px] font-mono text-[#9A948A] dark:text-[#6D6962]">
                      ●
                    </span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-semibold text-[#141413] dark:text-[#FAF9F6] tracking-tight mb-2">
                      {item.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-[#646059] dark:text-[#A6A199]">
                      {item.desc}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 5. 50/50 Split — Educator Story & Standards */}
      <section
        id="educator"
        className="scroll-mt-20 w-full bg-[#FAF9F6] dark:bg-[#121210] border-y border-[#E4E1DA] dark:border-[#23221F]"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-10 lg:px-16 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Studio Portrait */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] sm:aspect-[5/4] w-full overflow-hidden rounded-[22px] bg-[#1C1C19] shadow-sm">
              <img
                src="/images/vinay-educator.jpg"
                alt={`${APP_CONFIG.creator} — Lead Educator at ${APP_CONFIG.name}`}
                width={860}
                height={1147}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_18%]"
              />
            </div>
          </div>

          {/* Right Editorial Story */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <span className="inline-flex items-center gap-2 mb-4 px-3 py-1 rounded-full border border-[#DFDCD5] dark:border-[#2D2C28] bg-[#F4F2EE] dark:bg-[#1C1C19] text-[11px] font-semibold tracking-wide text-[#141413] dark:text-[#E6E2DA]">
              <GraduationCap className="h-3.5 w-3.5 text-[#760009] dark:text-[#FFB4AC]" />
              <span>IITian · IIT Madras</span>
            </span>
            <h2 className="font-headline text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.08] text-[#141413] dark:text-[#FAF9F6]">
              Teaching that builds lasting clarity
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5C5852] dark:text-[#B4AFA6] max-w-lg">
              {APP_CONFIG.name} was built by{' '}
              <strong className="font-semibold text-[#141413] dark:text-[#FAF9F6]">
                {APP_CONFIG.creator}
              </strong>
              , an <strong className="font-semibold text-[#141413] dark:text-[#FAF9F6]">IITian from IIT Madras</strong>,
              to give school students a serious, distraction-free testing environment with honest
              scoring and direct personal mentorship.
            </p>

            {/* Compact Student Batch Indicator */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['4', '6', '8', '10'].map((cls) => (
                  <span
                    key={cls}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#FAF9F6] dark:border-[#121210] bg-[#141413] dark:bg-[#2A2925] text-[10px] font-bold font-mono text-[#FAF9F6]"
                  >
                    {cls}
                  </span>
                ))}
              </div>
              <span className="text-xs font-medium text-[#5C5852] dark:text-[#B4AFA6]">
                <strong className="font-semibold text-[#141413] dark:text-[#FAF9F6] tabular-nums">
                  {stats.students}+
                </strong>{' '}
                active students across Classes 4th–10th
              </span>
            </div>

            <ul className="mt-7 space-y-3 text-sm text-[#2A2926] dark:text-[#E6E2DA]">
              <li className="flex items-center gap-3">
                <BookOpen className="h-4 w-4 text-[#760009] dark:text-[#FF9E94] shrink-0" />
                <span>Syllabus-aligned question banks with clear explanations</span>
              </li>
              <li className="flex items-center gap-3">
                <BarChart3 className="h-4 w-4 text-[#006399] dark:text-[#94CCFF] shrink-0" />
                <span>Detailed performance tracking &amp; live class leaderboards</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                <span>Direct WhatsApp support for doubts &amp; batch admissions</span>
              </li>
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/portfolio"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141413] hover:bg-[#2B2A28] dark:bg-[#F4F2EE] dark:hover:bg-white text-[#FAF9F6] dark:text-[#141413] px-7 py-3 text-sm font-semibold transition-colors shadow-sm"
              >
                <span>View Teacher Portfolio</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C9C4BA] dark:border-[#34332F] bg-transparent hover:bg-[#EAE7E0] dark:hover:bg-[#1B1B18] text-[#141413] dark:text-[#F4F2EE] px-6 py-3 text-sm font-semibold transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Chat with {APP_CONFIG.creator.split(' ')[0]} Sir</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Interactive Frequently Asked Questions Accordion */}
      <section
        id="faq"
        className="scroll-mt-20 mx-auto max-w-3xl w-full px-5 sm:px-8 py-16 sm:py-24"
      >
        <Reveal className="text-center mb-10 sm:mb-12">
          <h2 className="font-headline text-3xl sm:text-[40px] font-semibold tracking-[-0.03em] text-[#141413] dark:text-[#FAF9F6]">
            Frequently asked questions
          </h2>
          <p className="mt-3 text-sm text-[#5C5852] dark:text-[#B4AFA6]">
            Quick answers about classes, exams, proctoring, and account access.
          </p>
        </Reveal>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border overflow-hidden transition-colors duration-200 ${
                  isOpen
                    ? 'border-[#C9C4BA] dark:border-[#3A3934] bg-[#FFFFFF] dark:bg-[#181815] shadow-sm'
                    : 'border-[#DFDCD5] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#151513]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between gap-4 text-left hover:bg-[#F4F2EE]/60 dark:hover:bg-[#1C1C19] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#760009]"
                >
                  <span className="font-headline text-sm sm:text-[15px] font-semibold text-[#141413] dark:text-[#FAF9F6]">
                    {item.q}
                  </span>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D8D4CC] dark:border-[#2F2E2A] text-[#5C5852] dark:text-[#C8C3B8] transition-transform duration-300 ${
                      isOpen ? 'rotate-45 bg-[#141413] border-[#141413] text-white dark:bg-[#F4F2EE] dark:text-[#141413]' : ''
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
                <div className="accordion-panel" data-open={isOpen}>
                  <div className="accordion-inner">
                    <div className="px-5 sm:px-6 pb-5 pt-0 text-[13px] sm:text-sm leading-relaxed text-[#5C5852] dark:text-[#B4AFA6]">
                      {item.a}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7. Full-Bleed Dark Editorial Closing CTA */}
      <section className="relative overflow-hidden w-full bg-[#111110] text-white px-5 sm:px-10 py-20 sm:py-28">
        {/* Subtle glowing dusk horizon matching the reference video */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[-40%] mx-auto h-[420px] max-w-5xl rounded-full bg-gradient-to-r from-[#760009]/45 via-[#B45309]/40 to-[#00527F]/40 blur-3xl opacity-80" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#111110] via-transparent to-[#111110]/70" />

        <div className="relative z-10 mx-auto max-w-3xl text-center flex flex-col items-center">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C8C3B8] mb-4">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>{APP_CONFIG.name} · Classes 4th–10th</span>
          </span>

          <h2 className="font-headline text-3xl sm:text-[52px] font-semibold tracking-[-0.03em] leading-[1.06] text-white">
            Start learning together
          </h2>

          <p className="mt-4 text-sm sm:text-[15px] text-[#B4AFA6] max-w-lg leading-relaxed">
            Create your free student account in seconds, take scheduled tests, and track real
            progress directly with {APP_CONFIG.creator}.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={primaryCtaTo}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF9F6] hover:bg-white text-[#141413] px-7 py-3.5 text-sm font-semibold transition-colors shadow-md"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/15 backdrop-blur-sm text-white px-7 py-3.5 text-sm font-semibold transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
