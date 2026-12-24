import { useCallback, useEffect, useState } from 'react';
import { WatermarkBg } from './components/WatermarkBg';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { LoadingStage } from './components/LoadingStage';
import { QuizScreen } from './components/QuizScreen';
import { ResultScreen } from './components/ResultScreen';
import { DoubtDrawer } from './components/DoubtDrawer';
import { SyllabusModal } from './components/SyllabusModal';
import {
  clearAskedHistory,
  incrementAskedCount,
  loadAskedHistory,
  loadSoundPreference,
  loadStats,
  recordAskedQuestions,
  saveSoundPreference,
  updateStatsAfterRound,
} from './utils/storage';
import { soundEngine } from './utils/sound';
import type {
  ActiveScreen,
  AnswerRecord,
  AppStats,
  DoubtMessage,
  QuizConfig,
  QuizQuestion,
  SubjectKey,
} from './types';

export default function App() {
  const [screen, setScreen] = useState<ActiveScreen>('home');
  const [config, setConfig] = useState<QuizConfig>({
    subject: 'mix',
    count: 10,
    timerSeconds: 45,
  });

  const [stats, setStats] = useState<AppStats>(() => loadStats());
  const [historyCount, setHistoryCount] = useState<number>(() => loadAskedHistory().length);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPreference());

  // Live round state
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [reserveQuestion, setReserveQuestion] = useState<QuizQuestion | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxRoundStreak, setMaxRoundStreak] = useState(0);
  const [lifelines, setLifelines] = useState({
    fiftyFiftyUsed: false,
    hintUsed: false,
    flipUsed: false,
  });

  // Network / UX states
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);
  const [flipError, setFlipError] = useState<string | null>(null);

  // Modals & Drawers
  const [syllabusOpen, setSyllabusOpen] = useState(false);
  const [doubtState, setDoubtState] = useState<{
    open: boolean;
    question: QuizQuestion | null;
    userAnswerIndex: number | null;
  }>({
    open: false,
    question: null,
    userAnswerIndex: null,
  });
  const [doubtThreads, setDoubtThreads] = useState<Record<string, DoubtMessage[]>>({});

  useEffect(() => {
    saveSoundPreference(soundEnabled);
  }, [soundEnabled]);

  const startQuiz = useCallback(
    async (overrideSubject?: SubjectKey) => {
      const targetConfig = overrideSubject ? { ...config, subject: overrideSubject } : config;
      if (overrideSubject) {
        setConfig(targetConfig);
      }

      soundEngine.click(soundEnabled);
      setLoadError(null);
      setFlipError(null);
      setScreen('loading');

      const recentHistory = loadAskedHistory();
      const recentStems = recentHistory.slice(0, 60).map((item) => item.stem);

      try {
        const response = await fetch('/api/quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: targetConfig.subject,
            count: targetConfig.count,
            recentQuestions: recentStems,
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to generate quiz questions from Gemini.');
        }

        const fetchedQuestions: QuizQuestion[] = Array.isArray(data.questions)
          ? data.questions
          : [];
        if (fetchedQuestions.length === 0) {
          throw new Error('No questions were returned. Please retry.');
        }

        const updatedHistory = recordAskedQuestions(
          fetchedQuestions.map((q) => ({ stem: q.question, subject: q.subject }))
        );
        setHistoryCount(updatedHistory.length);
        setStats(incrementAskedCount(fetchedQuestions.length));

        setQuestions(fetchedQuestions);
        setReserveQuestion(data.reserveQuestion ?? null);
        setCurrentIndex(0);
        setRecords([]);
        setScore(0);
        setStreak(0);
        setMaxRoundStreak(0);
        setLifelines({ fiftyFiftyUsed: false, hintUsed: false, flipUsed: false });
        setDoubtThreads({});
        setScreen('quiz');
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Network error while generating live questions. Please retry.'
        );
        setScreen('home');
      }
    },
    [config, soundEnabled]
  );

  const handleClearHistory = () => {
    clearAskedHistory();
    setHistoryCount(0);
    soundEngine.click(soundEnabled);
  };

  const handleUseFiftyFifty = (): number[] => {
    const active = questions[currentIndex];
    if (!active) return [];
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== active.correctIndex);
    // Deterministically shuffle wrong indices to drop 2
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    setLifelines((prev) => ({ ...prev, fiftyFiftyUsed: true }));
    return wrongIndices.slice(0, 2);
  };

  const handleUseHint = () => {
    setLifelines((prev) => ({ ...prev, hintUsed: true }));
  };

  const handleFlipQuestion = async () => {
    const active = questions[currentIndex];
    if (!active || lifelines.flipUsed || isFlipping) return;

    setFlipError(null);

    // Prefer pre-fetched count + 1 live reserve AI question for instant flip
    if (reserveQuestion) {
      const replaced = reserveQuestion;
      setReserveQuestion(null);
      setQuestions((prev) => prev.map((q, idx) => (idx === currentIndex ? replaced : q)));
      const updatedHistory = recordAskedQuestions([
        { stem: replaced.question, subject: replaced.subject },
      ]);
      setHistoryCount(updatedHistory.length);
      setStats(incrementAskedCount(1));
      setLifelines((prev) => ({ ...prev, flipUsed: true }));
      return;
    }

    // Fallback: live fetch 1 fresh replacement question from Gemini API
    setIsFlipping(true);
    try {
      const excludeStems = [
        ...questions.map((q) => q.question),
        ...loadAskedHistory().slice(0, 40).map((h) => h.stem),
      ];
      const res = await fetch('/api/quiz/flip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject: config.subject, excludeStems }),
      });
      const data = await res.json();
      if (!res.ok || !data.question) {
        throw new Error(data.error || 'Could not flip to a new AI question.');
      }
      const nextQ: QuizQuestion = data.question;
      setQuestions((prev) => prev.map((q, idx) => (idx === currentIndex ? nextQ : q)));
      const updatedHistory = recordAskedQuestions([
        { stem: nextQ.question, subject: nextQ.subject },
      ]);
      setHistoryCount(updatedHistory.length);
      setStats(incrementAskedCount(1));
      setLifelines((prev) => ({ ...prev, flipUsed: true }));
    } catch (err) {
      setFlipError(err instanceof Error ? err.message : 'Flip failed. Please try again.');
    } finally {
      setIsFlipping(false);
    }
  };

  const handleSubmitAnswer = useCallback((record: AnswerRecord) => {
    setRecords((prev) => {
      if (prev.some((r) => r.questionId === record.questionId)) return prev;
      return [...prev, record];
    });
    if (record.isCorrect) {
      setScore((prev) => prev + 10);
      setStreak((prev) => {
        const nextStreak = prev + 1;
        setMaxRoundStreak((m) => Math.max(m, nextStreak));
        return nextStreak;
      });
    } else {
      setStreak(0);
    }
  }, []);

  const handleNextQuestion = () => {
    soundEngine.click(soundEnabled);
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setFlipError(null);
    } else {
      const correctCount = records.filter((r) => r.isCorrect).length;
      const accuracy = records.length > 0 ? (correctCount / records.length) * 100 : 0;
      const updatedStats = updateStatsAfterRound({
        score,
        accuracy,
        maxStreak: maxRoundStreak,
        questionsCount: 0, // already incremented when questions were issued
      });
      setStats(updatedStats);
      setScreen('result');
    }
  };

  const handleOpenDoubt = (question: QuizQuestion, userAnswerIndex: number | null) => {
    soundEngine.click(soundEnabled);
    setDoubtState({ open: true, question, userAnswerIndex });
  };

  const handleAppendDoubtMessages = (questionId: string, updated: DoubtMessage[]) => {
    setDoubtThreads((prev) => ({ ...prev, [questionId]: updated }));
  };

  const activeDoubtMessages = doubtState.question
    ? doubtThreads[doubtState.question.id] ?? []
    : [];

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060A18] text-slate-100">
      <WatermarkBg />

      <Header
        screen={screen}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onGoHome={() => {
          soundEngine.click(soundEnabled);
          setScreen('home');
        }}
        onOpenSyllabus={() => {
          soundEngine.click(soundEnabled);
          setSyllabusOpen(true);
        }}
      />

      {screen === 'home' && (
        <HomeScreen
          config={config}
          stats={stats}
          historyCount={historyCount}
          errorMessage={loadError}
          onChangeConfig={setConfig}
          onStartQuiz={() => startQuiz()}
          onClearHistory={handleClearHistory}
          onOpenSyllabus={() => setSyllabusOpen(true)}
        />
      )}

      {screen === 'loading' && <LoadingStage config={config} />}

      {screen === 'quiz' && (
        <QuizScreen
          questions={questions}
          currentIndex={currentIndex}
          timerSeconds={config.timerSeconds}
          score={score}
          streak={streak}
          soundEnabled={soundEnabled}
          lifelines={lifelines}
          isFlipping={isFlipping}
          flipError={flipError}
          onUseFiftyFifty={handleUseFiftyFifty}
          onUseHint={handleUseHint}
          onFlipQuestion={handleFlipQuestion}
          onSubmitAnswer={handleSubmitAnswer}
          onNextQuestion={handleNextQuestion}
          onOpenDoubt={handleOpenDoubt}
        />
      )}

      {screen === 'result' && (
        <ResultScreen
          records={records}
          maxStreak={maxRoundStreak}
          score={score}
          soundEnabled={soundEnabled}
          onNewRound={() => startQuiz()}
          onChangeSubject={() => {
            soundEngine.click(soundEnabled);
            setScreen('home');
          }}
          onOpenDoubt={handleOpenDoubt}
        />
      )}

      <DoubtDrawer
        open={doubtState.open}
        question={doubtState.question}
        userAnswerIndex={doubtState.userAnswerIndex}
        messages={activeDoubtMessages}
        onClose={() => setDoubtState((s) => ({ ...s, open: false }))}
        onAppendMessages={handleAppendDoubtMessages}
      />

      <SyllabusModal
        open={syllabusOpen}
        onClose={() => setSyllabusOpen(false)}
        onPracticeSubject={(subject) => startQuiz(subject)}
      />
    </div>
  );
}
