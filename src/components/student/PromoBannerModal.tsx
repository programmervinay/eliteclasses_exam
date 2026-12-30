import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight } from 'lucide-react';

interface PromoBannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageSrc: string;
  imageAlt: string;
  ctaTo?: string;
  ctaLabel?: string;
}

const CLOSE_ANIMATION_MS = 320;

export const PromoBannerModal: React.FC<PromoBannerModalProps> = ({
  isOpen,
  onClose,
  imageSrc,
  imageAlt,
  ctaTo,
  ctaLabel = 'View Test Schedule',
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);

  // Smooth mount/unmount orchestration for enter & exit transitions
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2) cancelAnimationFrame(raf2);
      };
    }

    setIsVisible(false);
    const timer = window.setTimeout(() => {
      setShouldRender(false);
    }, CLOSE_ANIMATION_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setIsVisible(false);
    onClose();
  }, [onClose]);

  // Close with Escape key and lock background scroll while open
  useEffect(() => {
    if (!shouldRender) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [shouldRender, handleClose]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 transition-opacity duration-300 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={imageAlt}
    >
      {/* Dimmed Backdrop (click anywhere outside poster to close) */}
      <div
        className="absolute inset-0 bg-[#020A18]/80 backdrop-blur-sm transition-opacity duration-300"
        onClick={handleClose}
      />

      {/* Poster Container */}
      <div
        className={`relative z-10 w-full max-w-[400px] sm:max-w-[440px] flex flex-col items-center transition-all duration-300 ${
          isVisible
            ? 'opacity-100 scale-100 translate-y-0 ease-[cubic-bezier(0.16,1,0.3,1)]'
            : 'opacity-0 scale-90 translate-y-4 ease-in'
        }`}
      >
        {/* Prominent Corner Cut (Close) Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close banner poster"
          title="Close"
          className="group absolute -top-3.5 -right-3.5 sm:-top-4 sm:-right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0B1C30] shadow-xl ring-2 ring-amber-400/90 hover:bg-rose-600 hover:text-white hover:ring-white active:scale-95 transition-all duration-200 focus:outline-none focus:ring-4 focus:ring-amber-300/60"
        >
          <X className="h-5 w-5 stroke-[2.5] transition-transform duration-200 group-hover:rotate-90" />
        </button>

        {/* Poster Card */}
        <div className="w-full overflow-hidden rounded-2xl border border-amber-400/40 bg-[#031426] shadow-2xl shadow-black/60">
          <img
            src={imageSrc}
            alt={imageAlt}
            className="block w-full h-auto max-h-[72vh] object-contain bg-[#031426] select-none"
            draggable={false}
          />

          {/* Compact Action Footer */}
          <div className="flex items-center gap-2.5 px-3.5 py-3 bg-[#05182D] border-t border-amber-400/20">
            {ctaTo && (
              <Link
                to={ctaTo}
                onClick={handleClose}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-[#0B1C30] px-4 py-2.5 text-xs sm:text-sm font-extrabold tracking-tight shadow-md transition-all active:scale-[0.98]"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={handleClose}
              className={`${
                ctaTo ? 'shrink-0 px-4' : 'flex-1 px-4'
              } inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white py-2.5 text-xs sm:text-sm font-semibold transition-colors active:scale-[0.98]`}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
