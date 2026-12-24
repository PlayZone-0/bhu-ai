import React, { useState } from 'react';
import { Play, RotateCcw, BookOpen, Check } from 'lucide-react';
import {
  SUBJECT_OPTIONS,
  type AppStats,
  type QuestionCountOption,
  type QuizConfig,
  type SubjectKey,
  type TimerOption,
} from '../types';

const CREST_SRC = '/src/assets/images/kbc_stage_crest_1798105522127.jpg';

interface HomeScreenProps {
  config: QuizConfig;
  stats: AppStats;
  historyCount: number;
  errorMessage: string | null;
  onChangeConfig: (next: QuizConfig) => void;
  onStartQuiz: () => void;
  onClearHistory: () => void;
  onOpenSyllabus: () => void;
}

const QUESTION_COUNTS: QuestionCountOption[] = [10, 15, 20];
const TIMER_OPTIONS: Array<{ value: TimerOption; label: string }> = [
  { value: 45, label: '45s' },
  { value: 60, label: '60s' },
  { value: 0, label: 'No Timer' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  config,
  stats,
  historyCount,
  errorMessage,
  onChangeConfig,
  onStartQuiz,
  onClearHistory,
  onOpenSyllabus,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearedToast, setClearedToast] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  const handleConfirmClear = () => {
    onClearHistory();
    setConfirmClear(false);
    setClearedToast(true);
    setTimeout(() => setClearedToast(false), 2600);
  };

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Hero section */}
      <section className="flex flex-col items-center text-center">
        <div className="mb-6 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#D4AF37]/45 bg-[#0A132B] shadow-[0_0_40px_rgba(212,175,55,0.22)] sm:h-28 sm:w-28">
          {!crestFailed ? (
            <img
              src={CREST_SRC}
              alt="BHU CHS AI KBC Stage Crest"
              referrerPolicy="no-referrer"
              onError={() => setCrestFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="font-display text-2xl font-bold text-[#F0CB5A]">CHS</span>
          )}
        </div>

        <p className="mb-2 text-xs font-medium tracking-[0.22em] text-[#D4AF37]">
          GAURAV BIND · BHU CHS Class 9th SET Preparation
        </p>

        <h1
          className="font-display max-w-3xl text-3xl font-bold tracking-[0.04em] text-[#FEF3C7] sm:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          BHU CHS AI KBC Quiz
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Fresh, syllabus-aligned MCQs generated live for Class 6–8 NCERT mastery. Zero repeated
          questions, strict subject language discipline, and instant step-by-step doubt solving.
        </p>
      </section>

      {/* Unboxed horizontal KPI strip */}
      <section
        aria-label="Preparation progress summary"
        className="mt-8 grid grid-cols-2 gap-6 border-y border-[#D4AF37]/20 py-5 sm:grid-cols-4"
      >
        <div className="text-center">
          <div className="font-mono-tabular text-2xl font-semibold text-[#FDE68A] sm:text-3xl">
            {stats.bestScore}
          </div>
          <div className="mt-1 text-xs text-slate-400">Best Score</div>
        </div>
        <div className="text-center">
          <div className="font-mono-tabular text-2xl font-semibold text-[#FDE68A] sm:text-3xl">
            {stats.bestAccuracy}%
          </div>
          <div className="mt-1 text-xs text-slate-400">Best Accuracy</div>
        </div>
        <div className="text-center">
          <div className="font-mono-tabular text-2xl font-semibold text-[#FDE68A] sm:text-3xl">
            {stats.maxStreak}
          </div>
          <div className="mt-1 text-xs text-slate-400">Max Streak</div>
        </div>
        <div className="text-center">
          <div className="font-mono-tabular text-2xl font-semibold text-[#FDE68A] sm:text-3xl">
            {stats.totalQuestionsAsked}
          </div>
          <div className="mt-1 text-xs text-slate-400">Questions Asked</div>
        </div>
      </section>

      {/* Error banner with Retry CTA */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-xl border border-red-500/45 bg-red-950/55 px-5 py-4 text-sm text-red-100 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onStartQuiz}
            className="rounded-lg border border-red-300/40 bg-red-900/60 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Configuration stage */}
      <section className="kbc-surface mt-8 rounded-2xl p-6 sm:p-8">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold tracking-[0.04em] text-[#FDE68A]">
              Choose Subject Mode
            </h2>
            <span className="text-xs text-slate-400">
              English: pure English · हिंदी: शुद्ध हिंदी · Others: bilingual
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SUBJECT_OPTIONS.map((opt) => {
              const selected = config.subject === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onChangeConfig({ ...config, subject: opt.key as SubjectKey })}
                  className={`group flex min-h-[88px] flex-col items-start justify-between rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A] ${
                    selected
                      ? 'border-[#F0CB5A] bg-[#1A2D5E]/90 shadow-[0_0_24px_rgba(212,175,55,0.22)]'
                      : 'border-[#D4AF37]/20 bg-[#0B1530]/75 hover:border-[#D4AF37]/55 hover:bg-[#13224A]/80'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`font-semibold ${
                        opt.key === 'hindi' ? 'font-hindi text-base' : 'text-[15px]'
                      } ${selected ? 'text-[#FEF3C7]' : 'text-slate-100'}`}
                    >
                      {opt.label}
                    </span>
                    {selected && <Check className="h-4 w-4 shrink-0 text-[#F0CB5A]" />}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{opt.subtitle}</p>
                  <span className="mt-2 text-[11px] font-medium text-[#D4AF37]/90">
                    {opt.languageNote}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question count & Timer controls */}
        <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#D4AF37]/15 pt-6 sm:grid-cols-2">
          <div>
            <label className="mb-3 block text-xs font-medium tracking-[0.06em] text-slate-300">
              Questions per Round
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#D4AF37]/20 bg-[#070E22] p-1">
              {QUESTION_COUNTS.map((countVal) => {
                const active = config.count === countVal;
                return (
                  <button
                    key={countVal}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, count: countVal })}
                    className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold font-mono-tabular transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A] ${
                      active
                        ? 'bg-[#D4AF37] text-[#090E20]'
                        : 'text-slate-300 hover:bg-[#13224A] hover:text-white'
                    }`}
                  >
                    {countVal} Qs
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-3 block text-xs font-medium tracking-[0.06em] text-slate-300">
              Timer per Question
            </label>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#D4AF37]/20 bg-[#070E22] p-1">
              {TIMER_OPTIONS.map((timerOpt) => {
                const active = config.timerSeconds === timerOpt.value;
                return (
                  <button
                    key={timerOpt.value}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, timerSeconds: timerOpt.value })}
                    className={`min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A] ${
                      active
                        ? 'bg-[#D4AF37] text-[#090E20]'
                        : 'text-slate-300 hover:bg-[#13224A] hover:text-white'
                    }`}
                  >
                    {timerOpt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Primary CTA row */}
        <div className="mt-8 flex flex-col items-stretch justify-between gap-4 border-t border-[#D4AF37]/15 pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span>
              <strong className="font-mono-tabular text-slate-200">{historyCount}</strong> unique
              questions tracked
            </span>
            <span aria-hidden="true">·</span>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => (historyCount > 0 ? setConfirmClear(true) : null)}
                disabled={historyCount === 0}
                className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FDE68A] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear History</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span className="text-amber-300">Reset asked history?</span>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="font-semibold text-red-300 hover:text-red-200 underline underline-offset-4"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
              </span>
            )}
            {clearedToast && <span className="text-emerald-300">History cleared</span>}
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenSyllabus}
              className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FDE68A]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Syllabus Search</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onStartQuiz}
            className="kbc-gold-btn inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-8 py-3 text-sm font-bold tracking-[0.04em] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF3C7]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Generate &amp; Play</span>
          </button>
        </div>
      </section>

      {/* Quiet stage footer info */}
      <footer className="mt-8 text-center text-xs text-slate-500">
        BHU CHS SET qualifying benchmark: 33% General / OBC / EWS · 25% SC / ST / OH · Press A–D to
        answer, Enter for next
      </footer>
    </main>
  );
};
