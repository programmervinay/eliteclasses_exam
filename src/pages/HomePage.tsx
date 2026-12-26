import React from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  ArrowRight,
  Zap,
  ShieldCheck,
  BarChart3,
  Trophy,
  Clock,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';
import { APP_CONFIG } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export const HomePage: React.FC = () => {
  const { user, isAdmin } = useAuth();

  const whatsappUrl = `https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent(
    `Hello Sir ${APP_CONFIG.creator.split(' ')[0]}, I am interested in ${APP_CONFIG.name} batches.`
  )}`;

  return (
    <div className="flex flex-col bg-[#F8F9FF] text-[#0B1C30] dark:bg-[#031427] dark:text-[#D3E4FE]">
      {/* Portfolio-Style Split Hero Section */}
      <section className="bg-white dark:bg-[#0B1C30] border-b border-[#E1BFBB]/80 dark:border-[#26364A] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-start text-left gap-5 sm:gap-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEDAD6]/80 dark:bg-[#59413E]/60 text-[#760009] dark:text-[#FFB4AC] text-xs font-semibold">
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span>Creator &amp; Lead Educator · {APP_CONFIG.creator}</span>
            </span>

            <div className="flex flex-col items-start gap-3">
              <h1 className="font-headline text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight leading-[1.15] text-[#0B1C30] dark:text-white text-balance">
                Academic Excellence with{' '}
                <span className="text-[#760009] dark:text-[#FFB4AC]">{APP_CONFIG.name}</span>
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/80 max-w-2xl">
                Official online examination and assessment portal for Classes 4th to 10th—featuring
                timed tests, proctored anti-cheat monitoring, dynamic student watermarking, and
                instant WhatsApp scorecards.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 w-full sm:w-auto">
              {user ? (
                <Link
                  to={isAdmin ? '/admin' : '/dashboard'}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#760009] hover:bg-[#991B1B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors"
                >
                  <span>Go to {isAdmin ? 'Teacher Portal' : 'Student Dashboard'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#760009] hover:bg-[#991B1B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors w-full sm:w-auto"
                  >
                    <span>Student Registration</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-white dark:bg-[#102034] text-[#0B1C30] dark:text-[#D3E4FE] border border-[#E1BFBB] dark:border-[#26364A] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F] px-6 py-3 text-sm font-semibold shadow-sm transition-colors w-full sm:w-auto"
                  >
                    <span>Student / Teacher Sign In</span>
                  </Link>
                </>
              )}
            </div>

            {/* 4 Key Trust Pillars */}
            <div className="w-full pt-6 mt-2 border-t border-[#E1BFBB]/80 dark:border-[#26364A] grid grid-cols-2 sm:grid-cols-4 gap-5">
              <div className="flex flex-col items-start gap-1">
                <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[#760009] dark:text-[#FFB4AC]">
                  4th–10th
                </span>
                <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70">
                  Dedicated Classes
                </span>
              </div>
              <div className="flex flex-col items-start gap-1">
                <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-[#15803D] dark:text-emerald-400">
                  100% Free
                </span>
                <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70">
                  Zero-Cost Access
                </span>
              </div>
              <div className="flex flex-col items-start gap-1">
                <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-[#006399] dark:text-[#94CCFF]">
                  Secure RLS
                </span>
                <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70">
                  Hidden Answer Keys
                </span>
              </div>
              <div className="flex flex-col items-start gap-1">
                <span className="font-mono text-xl sm:text-2xl font-bold tracking-tight text-[#0B1C30] dark:text-white">
                  WhatsApp
                </span>
                <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/70">
                  1-Click Scorecards
                </span>
              </div>
            </div>
          </div>

          {/* Right Portfolio Portrait Column (5 cols) */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-end">
            <div className="relative w-full max-w-[340px] sm:max-w-[370px]">
              <div className="relative p-2">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#FEDAD6]/90 dark:bg-[#59413E]/60 -rotate-3 transition-transform"
                  style={{ borderRadius: '44% 56% 62% 38% / 54% 40% 60% 46%' }}
                />
                <div
                  className="relative aspect-[4/5] w-full overflow-hidden bg-[#EFF4FF] dark:bg-[#102034] shadow-lg ring-4 ring-white dark:ring-[#0B1C30]"
                  style={{ borderRadius: '62% 38% 46% 54% / 52% 42% 58% 48%' }}
                >
                  <img
                    src="/images/vinay-prajapati.jpg?v=2"
                    alt={`${APP_CONFIG.creator}, Creator and Lead Educator of ${APP_CONFIG.name}`}
                    width={860}
                    height={1147}
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#EFF4FF] dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] shadow-sm">
                <div className="flex flex-col min-w-0">
                  <span className="font-headline text-sm sm:text-base font-bold text-[#0B1C30] dark:text-white truncate">
                    {APP_CONFIG.creator}
                  </span>
                  <span className="text-xs text-[#59413E] dark:text-[#D3E4FE]/75">
                    Founder &amp; Lead Educator
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FEDAD6] dark:bg-[#59413E]/70 text-[#760009] dark:text-[#FFB4AC] text-[11px] font-semibold shrink-0">
                  Classes 4th–10th
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What We Provide Showcase */}
      <section
        id="what-we-provide"
        className="mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-16 flex flex-col gap-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#006399] dark:text-[#94CCFF]">
              What We Provide
            </span>
            <h2 className="font-headline text-2xl sm:text-[28px] font-bold tracking-tight text-[#0B1C30] dark:text-white">
              Everything Students Need for Exam Mastery
            </h2>
          </div>
          <p className="text-sm text-[#59413E] dark:text-[#D3E4FE]/75 max-w-md leading-relaxed">
            Structured academic testing, concept clarity, and transparent progress tracking designed
            for school excellence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          <article className="p-6 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] shadow-sm flex flex-col gap-4">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FEDAD6] dark:bg-[#59413E]/70 text-[#760009] dark:text-[#FFB4AC] shrink-0">
              <Zap className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-headline text-base font-semibold text-[#0B1C30] dark:text-white">
                Daily Bites &amp; Major Exams
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Short daily practice sets alongside full-syllabus timed board simulations.
              </p>
            </div>
          </article>

          <article className="p-6 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] shadow-sm flex flex-col gap-4">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#E5EEFF] dark:bg-[#1B2B3F] text-[#006399] dark:text-[#94CCFF] shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-headline text-base font-semibold text-[#0B1C30] dark:text-white">
                Proctored Anti-Cheat Tests
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Tab-switch alerts, window blur detection, and dynamic student watermarking.
              </p>
            </div>
          </article>

          <article className="p-6 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] shadow-sm flex flex-col gap-4">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/70 text-[#14532D] dark:text-emerald-300 shrink-0">
              <BarChart3 className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-headline text-base font-semibold text-[#0B1C30] dark:text-white">
                Subject-Wise Analytics
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Instant accuracy breakdowns, detailed teacher explanations, and historical logs.
              </p>
            </div>
          </article>

          <article className="p-6 rounded-xl bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] shadow-sm flex flex-col gap-4">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#FEF3C7] dark:bg-amber-950/70 text-[#78350F] dark:text-amber-300 shrink-0">
              <Trophy className="h-5 w-5" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-headline text-base font-semibold text-[#0B1C30] dark:text-white">
                XP Tiers &amp; Leaderboard
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Earn XP on every passed assessment and share verified scorecards via WhatsApp.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Why Elite_Classes Leads Online Assessment */}
      <section className="bg-[#EFF4FF] dark:bg-[#0B1C30] border-y border-[#E1BFBB]/80 dark:border-[#26364A] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl flex flex-col gap-10">
          <div className="flex flex-col items-center text-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#760009] dark:text-[#FFB4AC]">
              Engineered for Integrity &amp; Precision
            </span>
            <h2 className="font-headline text-2xl sm:text-[28px] font-bold tracking-tight text-[#0B1C30] dark:text-white">
              Why {APP_CONFIG.name} Leads Online Assessment
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
            <article className="h-full bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#FEDAD6] dark:bg-[#59413E]/70 text-[#760009] dark:text-[#FFB4AC]">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <h3 className="font-headline text-base font-bold text-[#0B1C30] dark:text-white">
                Anti-Cheating Monitoring
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Detects fullscreen departures, tab switches, and focus loss using the Page
                Visibility API, logging all events to teacher dashboards.
              </p>
              <ul className="mt-auto flex flex-col gap-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Fullscreen enforcement</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Tab-switching logs</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Dynamic student watermark</span>
                </li>
              </ul>
            </article>

            <article className="h-full bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#E5EEFF] dark:bg-[#1B2B3F] text-[#006399] dark:text-[#94CCFF]">
                <Clock className="h-5 w-5" />
              </span>
              <h3 className="font-headline text-base font-bold text-[#0B1C30] dark:text-white">
                Dynamic Timers &amp; Modes
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Choose between per-question countdowns, whole-examination timers, or deadline-based
                modes to simulate real exam standards.
              </p>
              <ul className="mt-auto flex flex-col gap-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Per-question auto-save</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Next-only locked navigation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Server-side time sync</span>
                </li>
              </ul>
            </article>

            <article className="h-full bg-white dark:bg-[#102034] border border-[#E1BFBB]/80 dark:border-[#26364A] rounded-xl p-6 shadow-sm flex flex-col gap-4">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#DCFCE7] dark:bg-emerald-950/70 text-[#14532D] dark:text-emerald-300">
                <MessageSquare className="h-5 w-5" />
              </span>
              <h3 className="font-headline text-base font-bold text-[#0B1C30] dark:text-white">
                Instant WhatsApp Scorecard
              </h3>
              <p className="text-xs leading-relaxed text-[#59413E] dark:text-[#D3E4FE]/75">
                Students can immediately share their verified result card directly with Teacher{' '}
                {APP_CONFIG.creator} via WhatsApp with a single click.
              </p>
              <ul className="mt-auto flex flex-col gap-2 text-xs text-[#0B1C30] dark:text-[#D3E4FE]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Instant percentage &amp; pass/fail</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Pre-formatted WhatsApp text</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-emerald-400 shrink-0" />
                  <span>Secure answer key review</span>
                </li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* Direct Teacher Guidance CTA */}
      <section className="mx-auto max-w-5xl w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-[#760009] dark:bg-[#991B1B] text-white rounded-xl p-6 sm:p-8 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FFAAA1]">
              Direct Teacher Guidance
            </span>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-white">
              Have questions or need batch admission?
            </h2>
            <p className="text-xs sm:text-sm text-[#FFDAD6] max-w-xl leading-relaxed">
              Contact Teacher {APP_CONFIG.creator} directly for course enrollments, examination
              schedules, or test feedback.
            </p>
          </div>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white text-[#15803D] hover:bg-[#EFF4FF] text-sm font-semibold shadow-sm transition-colors shrink-0 w-full sm:w-auto"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </section>
    </div>
  );
};
