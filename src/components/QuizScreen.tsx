import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Lightbulb,
  RefreshCw,
  Scissors,
  MessageSquare,
  ArrowRight,
  Lock,
} from 'lucide-react';
import type { AnswerRecord, QuizQuestion, TimerOption } from '../types';
import { soundEngine } from '../utils/sound';

interface QuizScreenProps {
  questions: QuizQuestion[];
  currentIndex: number;
  timerSeconds: TimerOption;
  score: number;
  streak: number;
  soundEnabled: boolean;
  lifelines: {
    fiftyFiftyUsed: boolean;
    hintUsed: boolean;
    flipUsed: boolean;
  };
  isFlipping: boolean;
  flipError: string | null;
  onUseFiftyFifty: () => number[];
  onUseHint: () => void;
  onFlipQuestion: () => void;
  onSubmitAnswer: (record: AnswerRecord) => void;
  onNextQuestion: () => void;
  onOpenDoubt: (question: QuizQuestion, userAnswerIndex: number | null) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuizScreen: React.FC<QuizScreenProps> = ({
  questions,
  currentIndex,
  timerSeconds,
  score,
  streak,
  soundEnabled,
  lifelines,
  isFlipping,
  flipError,
  onUseFiftyFifty,
  onUseHint,
  onFlipQuestion,
  onSubmitAnswer,
  onNextQuestion,
  onOpenDoubt,
}) => {
  const question = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [phase, setPhase] = useState<'answering' | 'locked' | 'revealed'>('answering');
  const [timedOut, setTimedOut] = useState(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [hintVisible, setHintVisible] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(timerSeconds);

  const startedAtRef = useRef<number>(Date.now());
  const lockTimerRef = useRef<number | null>(null);
  const lastTickSecRef = useRef<number>(-1);

  // Reset per-question interactive state whenever active question ID changes
  useEffect(() => {
    setSelectedIndex(null);
    setPhase('answering');
    setTimedOut(false);
    setEliminatedIndices([]);
    setHintVisible(false);
    setTimeLeft(timerSeconds);
    startedAtRef.current = Date.now();
    lastTickSecRef.current = -1;
    if (lockTimerRef.current) {
      window.clearTimeout(lockTimerRef.current);
      lockTimerRef.current = null;
    }
  }, [question?.id, timerSeconds]);

  useEffect(() => {
    return () => {
      if (lockTimerRef.current) {
        window.clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  // Countdown timer effect
  useEffect(() => {
    if (!question || timerSeconds === 0 || phase !== 'answering') return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.1);
        const whole = Math.ceil(next);
        if (whole <= 10 && whole > 0 && whole !== lastTickSecRef.current) {
          lastTickSecRef.current = whole;
          soundEngine.tick(soundEnabled, whole <= 5);
        }
        if (next <= 0) {
          window.clearInterval(interval);
          setTimedOut(true);
          setPhase('revealed');
          soundEngine.wrong(soundEnabled);
          const timeTaken = Math.round((Date.now() - startedAtRef.current) / 1000);
          onSubmitAnswer({
            questionId: question.id,
            question,
            selectedIndex: null,
            isCorrect: false,
            timeTakenSec: Math.min(timerSeconds, timeTaken),
            usedHint: hintVisible,
            usedFiftyFifty: eliminatedIndices.length > 0,
            timedOut: true,
          });
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    question,
    timerSeconds,
    phase,
    soundEnabled,
    onSubmitAnswer,
    hintVisible,
    eliminatedIndices.length,
  ]);

  const handleSelectOption = (index: number) => {
    if (phase !== 'answering' || eliminatedIndices.includes(index) || isFlipping) return;
    setSelectedIndex(index);
    setPhase('locked');
    soundEngine.lock(soundEnabled);

    const timeTaken = Math.round((Date.now() - startedAtRef.current) / 1000);
    const isCorrect = index === question.correctIndex;

    // Brief dramatic KBC lock beat before reveal
    lockTimerRef.current = window.setTimeout(() => {
      setPhase('revealed');
      if (isCorrect) {
        soundEngine.correct(soundEnabled);
      } else {
        soundEngine.wrong(soundEnabled);
      }
      onSubmitAnswer({
        questionId: question.id,
        question,
        selectedIndex: index,
        isCorrect,
        timeTakenSec: timeTaken,
        usedHint: hintVisible,
        usedFiftyFifty: eliminatedIndices.length > 0,
        timedOut: false,
      });
    }, 480);
  };

  // Keyboard shortcuts: A/B/C/D to answer, Enter for Next
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (phase === 'answering' && !isFlipping) {
        const idx = ['a', 'b', 'c', 'd'].indexOf(key);
        if (idx !== -1 && !eliminatedIndices.includes(idx)) {
          e.preventDefault();
          handleSelectOption(idx);
        }
      } else if (phase === 'revealed' && e.key === 'Enter') {
        e.preventDefault();
        onNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!question) return null;

  const isHindiSubject = question.subject === 'Hindi';
  const progressRatio = timerSeconds > 0 ? Math.max(0, Math.min(1, timeLeft / timerSeconds)) : 1;
  const isUrgent = timerSeconds > 0 && timeLeft <= 10 && phase === 'answering';

  const handleFiftyFiftyClick = () => {
    if (lifelines.fiftyFiftyUsed || phase !== 'answering') return;
    const removed = onUseFiftyFifty();
    setEliminatedIndices(removed);
    soundEngine.lifeline(soundEnabled);
  };

  const handleHintClick = () => {
    if (lifelines.hintUsed || phase !== 'answering') return;
    onUseHint();
    setHintVisible(true);
    soundEngine.lifeline(soundEnabled);
  };

  const handleFlipClick = () => {
    if (lifelines.flipUsed || phase !== 'answering' || isFlipping) return;
    soundEngine.lifeline(soundEnabled);
    onFlipQuestion();
  };

  return (
    <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Top round status bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/20 pb-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="font-mono-tabular font-semibold text-[#FDE68A]">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-medium text-slate-200">{question.subject}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="text-slate-400">{question.topic}</span>
          {question.calibration && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-xs font-medium text-[#D4AF37]">
                {question.calibration.difficultyLabel}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-5 text-sm font-mono-tabular">
          <span className="text-slate-300">
            Score <strong className="text-[#FDE68A]">{score}</strong>
          </span>
          <span className="text-slate-300">
            Streak <strong className="text-emerald-300">{streak}</strong>
          </span>
        </div>
      </div>

      {/* Countdown timer bar + lifelines row */}
      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {timerSeconds > 0 ? (
          <div className="flex-1 max-w-md">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isUrgent ? 'text-red-300' : 'text-slate-300'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{isUrgent ? 'Hurry · Time Left' : 'Time Left'}</span>
              </span>
              <span
                className={`font-mono-tabular font-semibold ${
                  isUrgent ? 'text-red-300' : 'text-[#FDE68A]'
                }`}
              >
                {Math.ceil(timeLeft)}s
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E1A36]">
              <div
                className="timer-bar-fill h-full origin-left rounded-full transition-transform duration-100 ease-linear"
                style={{
                  transform: `scaleX(${progressRatio})`,
                  background: isUrgent
                    ? 'linear-gradient(90deg, #dc2626, #f87171)'
                    : 'linear-gradient(90deg, #b9891f, #f0cb5a)',
                }}
              />
            </div>
          </div>
        ) : (
          <div className="text-xs font-medium text-slate-400">Untimed Practice Mode</div>
        )}

        {/* 3 One-time KBC Lifelines */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleFiftyFiftyClick}
            disabled={lifelines.fiftyFiftyUsed || phase !== 'answering' || isFlipping}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#0D1A3B] px-3 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:border-[#F0CB5A] hover:bg-[#172B5E] disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0"
          >
            <Scissors className="h-3.5 w-3.5" />
            <span>50:50</span>
          </button>

          <button
            type="button"
            onClick={handleHintClick}
            disabled={lifelines.hintUsed || phase !== 'answering' || isFlipping}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#0D1A3B] px-3 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:border-[#F0CB5A] hover:bg-[#172B5E] disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0"
          >
            <Lightbulb className="h-3.5 w-3.5" />
            <span>Hint</span>
          </button>

          <button
            type="button"
            onClick={handleFlipClick}
            disabled={lifelines.flipUsed || phase !== 'answering' || isFlipping}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#0D1A3B] px-3 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:border-[#F0CB5A] hover:bg-[#172B5E] disabled:cursor-not-allowed disabled:opacity-35 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFlipping ? 'animate-spin' : ''}`} />
            <span>{isFlipping ? 'Flipping...' : 'Flip Q'}</span>
          </button>
        </div>
      </div>

      {flipError && (
        <div className="mt-4 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-2.5 text-xs text-red-200">
          {flipError}
        </div>
      )}

      {/* KBC Main Question Stage Card */}
      <section className="kbc-surface mt-6 rounded-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2
            className={`text-lg font-semibold leading-relaxed text-[#FEF9E7] sm:text-xl lg:text-2xl ${
              isHindiSubject ? 'font-hindi' : ''
            }`}
          >
            {question.question}
          </h2>
        </div>

        {/* Hint reveal strip */}
        {hintVisible && (
          <div className="mt-5 rounded-xl border border-[#D4AF37]/35 bg-[#1B2B52]/75 px-4 py-3 text-sm text-[#FDE68A]">
            <span className="font-semibold">Hint: </span>
            <span className={isHindiSubject ? 'font-hindi text-slate-100' : 'text-slate-100'}>
              {question.hint}
            </span>
          </div>
        )}
      </section>

      {/* 2x2 A/B/C/D Option Grid */}
      <section className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2" aria-label="Answer choices">
        {question.options.map((optText, idx) => {
          const isEliminated = eliminatedIndices.includes(idx);
          const isSelected = selectedIndex === idx;
          const isCorrectOption = idx === question.correctIndex;

          let stateClass = 'kbc-option';
          let statusLabel: string | null = null;
          let iconEl: React.ReactNode = null;

          if (phase === 'locked' && isSelected) {
            stateClass = 'kbc-option-locked';
            statusLabel = 'LOCKED';
            iconEl = <Lock className="h-4 w-4 text-amber-300 shrink-0" />;
          } else if (phase === 'revealed') {
            if (isCorrectOption) {
              stateClass = 'kbc-option-correct';
              statusLabel = 'CORRECT';
              iconEl = <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />;
            } else if (isSelected && !isCorrectOption) {
              stateClass = 'kbc-option-wrong';
              statusLabel = 'WRONG';
              iconEl = <XCircle className="h-4 w-4 text-red-300 shrink-0" />;
            }
          }

          return (
            <button
              key={`${question.id}-opt-${idx}`}
              type="button"
              onClick={() => handleSelectOption(idx)}
              disabled={phase !== 'answering' || isEliminated || isFlipping}
              className={`${stateClass} flex min-h-[68px] items-center justify-between gap-3 rounded-xl px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0CB5A] ${
                isEliminated
                  ? 'opacity-25 line-through cursor-not-allowed'
                  : phase === 'revealed' && !isCorrectOption && !isSelected
                  ? 'opacity-60'
                  : ''
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <span className="font-mono-tabular mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#D4AF37]/45 bg-[#070E22]/80 text-xs font-semibold text-[#FDE68A]">
                  {OPTION_LETTERS[idx]}
                </span>
                <span
                  className={`text-sm leading-snug text-slate-100 sm:text-[15px] ${
                    isHindiSubject ? 'font-hindi' : ''
                  }`}
                >
                  {optText}
                </span>
              </div>

              {statusLabel && (
                <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider shrink-0">
                  {iconEl}
                  <span
                    className={
                      statusLabel === 'CORRECT'
                        ? 'text-emerald-200'
                        : statusLabel === 'WRONG'
                        ? 'text-red-200'
                        : 'text-amber-200'
                    }
                  >
                    {statusLabel}
                  </span>
                </span>
              )}
            </button>
          );
        })}
      </section>

      {/* Instant Explanation & Action Deck after Reveal */}
      {phase === 'revealed' && (
        <section className="kbc-surface mt-6 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4AF37]/15 pb-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {selectedIndex === question.correctIndex ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span className="text-emerald-300">Correct Answer · +10 Points</span>
                </>
              ) : timedOut ? (
                <>
                  <Clock className="h-5 w-5 text-red-400" />
                  <span className="text-red-300">
                    Time Up · Correct is {OPTION_LETTERS[question.correctIndex]}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-400" />
                  <span className="text-red-300">
                    Incorrect · Correct is {OPTION_LETTERS[question.correctIndex]}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenDoubt(question, selectedIndex)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#12224A] px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A] transition-colors hover:bg-[#1B3168] whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Ask Doubt</span>
            </button>
          </div>

          <p
            className={`mt-4 text-sm leading-relaxed text-slate-200 sm:text-[15px] ${
              isHindiSubject ? 'font-hindi' : ''
            }`}
          >
            {question.explanation}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-slate-400">Tip: Press Enter for next question</span>
            <button
              type="button"
              onClick={onNextQuestion}
              className="kbc-gold-btn inline-flex min-h-[46px] items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold whitespace-nowrap shrink-0"
            >
              <span>{isLastQuestion ? 'View Results' : 'Next Question'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}
    </main>
  );
};
