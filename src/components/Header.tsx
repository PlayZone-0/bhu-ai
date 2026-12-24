import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { ActiveScreen } from '../types';

interface HeaderProps {
  screen: ActiveScreen;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onGoHome: () => void;
  onOpenSyllabus: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  screen,
  soundEnabled,
  onToggleSound,
  onGoHome,
  onOpenSyllabus,
}) => {
  return (
    <header className="relative z-20 border-b border-[#D4AF37]/20 bg-[#060A18]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-base font-bold tracking-[0.08em] text-[#F0CB5A] transition-opacity hover:opacity-85 sm:text-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70 rounded"
        >
          BHU CHS AI KBC
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="flex items-center gap-5 text-sm font-medium text-slate-300 sm:gap-7">
          <button
            type="button"
            onClick={onGoHome}
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70 rounded ${
              screen === 'home' ? 'text-[#FDE68A] underline decoration-[#D4AF37] underline-offset-8' : ''
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={onOpenSyllabus}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70 rounded"
          >
            Syllabus
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors hover:text-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70 rounded"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-[#F0CB5A]" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {screen === 'quiz' ? (
            <button
              type="button"
              onClick={onGoHome}
              className="rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:bg-[#D4AF37]/15 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70"
            >
              Exit Round
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenSyllabus}
              className="rounded-lg border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:bg-[#D4AF37]/15 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A]/70"
            >
              Exam Guide
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
