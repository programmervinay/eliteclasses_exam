import React from 'react';
import { ShieldCheck, MessageSquare } from 'lucide-react';
import { APP_CONFIG } from '../../lib/supabase';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-white/60 dark:border-white/[0.08] bg-white/70 dark:bg-[#071525]/70 backdrop-blur-xl px-4 sm:px-6 py-5 text-[#59413E] dark:text-[#D3E4FE]/75">
      <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
          <span className="font-headline text-sm font-bold text-[#0B1C30] dark:text-[#D3E4FE]">
            {APP_CONFIG.name}
          </span>
          <span className="px-2.5 py-0.5 rounded bg-[#EFF4FF] dark:bg-[#1B2B3F] text-[11px] font-semibold text-[#59413E] dark:text-[#D3E4FE]">
            Class 4th to 10th Standard
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Proctored &amp; Watermarked</span>
          </span>
          <a
            href={`https://wa.me/91${APP_CONFIG.adminWhatsApp}?text=${encodeURIComponent('Hello Sir Vinay, I have a query regarding Elite_Classes.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] dark:text-emerald-400 hover:underline"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>WhatsApp Support</span>
          </a>
        </div>

        <p className="text-[11px] text-center sm:text-right text-[#59413E]/85 dark:text-[#D3E4FE]/60">
          © {new Date().getFullYear()} {APP_CONFIG.name} • Powered by {APP_CONFIG.creator}. All rights reserved.
        </p>
      </div>
    </footer>
  );
};
