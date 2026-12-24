import React, { useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  RotateCcw,
  SlidersHorizontal,
  Award,
  Clock,
} from 'lucide-react';
import type { AnswerRecord, QuizQuestion } from '../types';
import { fireCelebrationConfetti } from '../utils/confetti';
import { soundEngine } from '../utils/sound';

interface ResultScreenProps {
  records: AnswerRecord[];
  maxStreak: number;
  score: number;
  soundEnabled: boolean;
  onNewRound: () => void;
  onChangeSubject: () => void;
  onOpenDoubt: (question: QuizQuestion, userAnswerIndex: number | null) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const ResultScreen: React.FC<ResultScreenProps> = ({
  records,
  maxStreak,
  score,
  soundEnabled,
  onNewRound,
  onChangeSubject,
  onOpenDoubt,
}) => {
  const total = records.length;
  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const totalTimeSec = records.reduce((acc, r) => acc + r.timeTakenSec, 0);

  useEffect(() => {
    if (accuracy >= 80) {
      fireCelebrationConfetti();
      soundEngine.fanfare(soundEnabled);
    }
  }, [accuracy, soundEnabled]);

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, { correct: number; total: number }>();
    for (const r of records) {
      const entry = map.get(r.question.subject) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (r.isCorrect) entry.correct += 1;
      map.set(r.question.subject, entry);
    }
    return Array.from(map.entries()).map(([subject, data]) => ({
      subject,
      correct: data.correct,
      total: data.total,
      pct: Math.round((data.correct / data.total) * 100),
    }));
  }, [records]);

  const qualifiedGen = accuracy >= 33;
  const qualifiedReserved = accuracy >= 25;

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Hero Summary */}
      <section className="kbc-surface rounded-2xl p-6 text-center sm:p-10">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/45 bg-[#12224A]">
          <Award className="h-7 w-7 text-[#F0CB5A]" />
        </div>
        <p className="text-xs font-medium tracking-[0.2em] text-[#D4AF37]">
          GAURAV BIND · Round Complete
        </p>
        <h1 className="font-display mt-2 text-3xl font-bold text-[#FEF3C7] sm:text-4xl">
          {accuracy >= 80
            ? 'Outstanding Performance!'
            : accuracy >= 50
            ? 'Strong Preparation Round'
            : 'Keep Practicing, You Will Master It'}
        </h1>

        {/* Key metrics */}
        <div className="mt-8 grid grid-cols-2 gap-6 border-y border-[#D4AF37]/20 py-5 sm:grid-cols-4">
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-[#FDE68A] sm:text-3xl">
              {score}
            </div>
            <div className="mt-1 text-xs text-slate-400">Final Score</div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-[#FDE68A] sm:text-3xl">
              {accuracy}%
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Accuracy ({correctCount}/{total})
            </div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-emerald-300 sm:text-3xl">
              {maxStreak}
            </div>
            <div className="mt-1 text-xs text-slate-400">Max Streak</div>
          </div>
          <div>
            <div className="font-mono-tabular text-2xl font-bold text-slate-100 sm:text-3xl">
              {Math.floor(totalTimeSec / 60)}m {totalTimeSec % 60}s
            </div>
            <div className="mt-1 text-xs text-slate-400">Total Time</div>
          </div>
        </div>

        {/* Qualifying benchmark note */}
        <p className="mt-5 text-sm text-slate-300">
          BHU CHS qualifying benchmark: <strong className="text-[#FDE68A]">33% Gen/OBC/EWS</strong>{' '}
          ({qualifiedGen ? 'Met' : 'Not yet met'}) ·{' '}
          <strong className="text-[#FDE68A]">25% SC/ST/OH</strong> (
          {qualifiedReserved ? 'Met' : 'Not yet met'}).
        </p>

        {/* Action buttons */}
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onNewRound}
            className="kbc-gold-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-bold whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>New AI Round</span>
          </button>
          <button
            type="button"
            onClick={onChangeSubject}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#0D1A3B] px-7 py-3 text-sm font-semibold text-[#FDE68A] transition-colors hover:bg-[#162958] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Change Subject</span>
          </button>
        </div>
      </section>

      {/* Subject-wise breakdown */}
      {subjectBreakdown.length > 1 && (
        <section className="kbc-surface mt-8 rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-[#FDE68A]">
            Subject Breakdown
          </h2>
          <div className="mt-5 space-y-4">
            {subjectBreakdown.map((row) => (
              <div key={row.subject}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-200">{row.subject}</span>
                  <span className="font-mono-tabular text-xs text-slate-300">
                    {row.correct}/{row.total} ({row.pct}%)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#091229]">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${row.pct}%`,
                      background:
                        row.pct >= 70
                          ? 'linear-gradient(90deg, #059669, #34d399)'
                          : row.pct >= 33
                          ? 'linear-gradient(90deg, #b9891f, #f0cb5a)'
                          : 'linear-gradient(90deg, #b91c1c, #f87171)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Review List */}
      <section className="mt-8">
        <h2 className="font-display mb-4 text-xl font-semibold text-[#FDE68A]">
          Full Question Review
        </h2>

        <div className="space-y-4">
          {records.map((rec, i) => {
            const isHindi = rec.question.subject === 'Hindi';
            return (
              <article
                key={rec.questionId}
                className="kbc-surface rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D4AF37]/15 pb-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-400">
                    <span className="font-mono-tabular font-semibold text-[#FDE68A]">
                      Q{i + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-200">{rec.question.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{rec.question.topic}</span>
                    {rec.question.calibration && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D4AF37]">
                          {rec.question.calibration.difficultyLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 font-semibold">
                    {rec.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span className="text-emerald-300">Correct</span>
                      </>
                    ) : rec.timedOut ? (
                      <>
                        <Clock className="h-4 w-4 text-red-400" />
                        <span className="text-red-300">Timed Out</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-red-400" />
                        <span className="text-red-300">Wrong</span>
                      </>
                    )}
                  </div>
                </div>

                <h3
                  className={`mt-4 text-base font-semibold leading-relaxed text-[#FEF9E7] ${
                    isHindi ? 'font-hindi' : ''
                  }`}
                >
                  {rec.question.question}
                </h3>

                <div className="mt-3 flex flex-col gap-1.5 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
                  <span className="text-slate-300">
                    Your Answer:{' '}
                    <strong
                      className={
                        rec.isCorrect ? 'text-emerald-300' : 'text-red-300'
                      }
                    >
                      {rec.selectedIndex !== null
                        ? `${LETTERS[rec.selectedIndex]}) ${rec.question.options[rec.selectedIndex]}`
                        : 'Not answered'}
                    </strong>
                  </span>
                  {!rec.isCorrect && (
                    <span className="text-slate-300">
                      Correct Answer:{' '}
                      <strong className="text-emerald-300">
                        {LETTERS[rec.question.correctIndex]}) {rec.question.options[rec.question.correctIndex]}
                      </strong>
                    </span>
                  )}
                </div>

                <p
                  className={`mt-3 text-sm leading-relaxed text-slate-300 ${
                    isHindi ? 'font-hindi' : ''
                  }`}
                >
                  {rec.question.explanation}
                </p>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenDoubt(rec.question, rec.selectedIndex)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#12224A] px-4 py-1.5 text-xs font-semibold text-[#FDE68A] transition-colors hover:bg-[#1B3168]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask Doubt</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
