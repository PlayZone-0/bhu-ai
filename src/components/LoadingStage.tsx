import React from 'react';
import { Loader2 } from 'lucide-react';
import { SUBJECT_OPTIONS, type QuizConfig } from '../types';

interface LoadingStageProps {
  config: QuizConfig;
}

export const LoadingStage: React.FC<LoadingStageProps> = ({ config }) => {
  const subjectMeta = SUBJECT_OPTIONS.find((s) => s.key === config.subject);

  return (
    <main className="relative z-10 mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <div className="kbc-surface w-full rounded-2xl p-8 sm:p-12">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#0D1A3B] shadow-[0_0_32px_rgba(212,175,55,0.22)]">
          <Loader2 className="h-7 w-7 animate-spin text-[#F0CB5A]" />
        </div>
        <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37]">
          GAURAV BIND · Preparing Live Stage
        </p>
        <h2 className="font-display mt-3 text-2xl font-bold text-[#FEF3C7] sm:text-3xl">
          Generating Fresh AI Questions
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Creating {config.count} + 1 reserve live MCQs for{' '}
          <strong className="text-[#FDE68A]">{subjectMeta?.label ?? config.subject}</strong>,
          checking your asked history to avoid repeats, and balancing NCERT Class 6–8 syllabus
          topics.
        </p>
      </div>
    </main>
  );
};
