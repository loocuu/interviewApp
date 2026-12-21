import { useEffect, useMemo, useState } from 'react';
import rawDb from './data/questions.json';
import type { AnswerRecord, PreparedQuestion, QuestionBank, QuizConfig } from './types';
import {
  buildQuizSession,
  emptyStats,
  getCategoryMap,
  loadStats,
  prepareQuestion,
  saveStats,
  shuffleArray,
  type QuizStats,
} from './utils/quiz';
import { SetupScreen } from './components/SetupScreen';
import { QuizScreen } from './components/QuizScreen';
import { ResultsScreen } from './components/ResultsScreen';

const db = rawDb as QuestionBank;

type Screen = 'setup' | 'quiz' | 'results';
type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem('fe-quiz-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [screen, setScreen] = useState<Screen>('setup');
  const [config, setConfig] = useState<QuizConfig>({
    category: 'random',
    count: 10,
    shuffleOptions: true,
  });
  const [stats, setStats] = useState<QuizStats>(() => loadStats());
  const [sessionQuestions, setSessionQuestions] = useState<PreparedQuestion[]>([]);
  const [sessionAnswers, setSessionAnswers] = useState<AnswerRecord[]>([]);
  const [sessionTimeMs, setSessionTimeMs] = useState(0);
  const [runKey, setRunKey] = useState(0);

  const categoryMap = useMemo(() => getCategoryMap(db.categories), []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('fe-quiz-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  function startSession(overrideConfig?: QuizConfig) {
    const activeConfig = overrideConfig ?? config;
    const prepared = buildQuizSession(db.questions, activeConfig);
    setSessionQuestions(prepared);
    setSessionAnswers([]);
    setSessionTimeMs(0);
    setRunKey((k) => k + 1);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleComplete(answers: AnswerRecord[], totalTimeMs: number) {
    setSessionAnswers(answers);
    setSessionTimeMs(totalTimeMs);

    const correctCount = answers.filter((a) => a.isCorrect).length;
    const pct = Math.round((correctCount / sessionQuestions.length) * 100);
    const byCat = { ...stats.byCategory };
    const qMap = new Map(sessionQuestions.map((q) => [q.id, q]));

    for (const ans of answers) {
      const q = qMap.get(ans.questionId);
      if (!q) continue;
      const prev = byCat[q.category] ?? { answered: 0, correct: 0 };
      byCat[q.category] = {
        answered: prev.answered + 1,
        correct: prev.correct + (ans.isCorrect ? 1 : 0),
      };
    }

    const nextStats: QuizStats = {
      totalAnswered: stats.totalAnswered + answers.length,
      totalCorrect: stats.totalCorrect + correctCount,
      sessionsCompleted: stats.sessionsCompleted + 1,
      lastScorePct: pct,
      lastCategoryLabel:
        config.category === 'random'
          ? 'Random'
          : (categoryMap.get(config.category)?.shortName ?? config.category),
      byCategory: byCat,
    };
    setStats(nextStats);
    saveStats(nextStats);

    setScreen('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRetryMissed() {
    const missedIds = new Set(
      sessionAnswers.filter((a) => !a.isCorrect).map((a) => a.questionId)
    );
    const missedBase = sessionQuestions
      .filter((q) => missedIds.has(q.id))
      .map((q) => db.questions.find((orig) => orig.id === q.id) ?? q);
    const prepared = shuffleArray(missedBase).map((q) =>
      prepareQuestion(q, config.shuffleOptions)
    );
    setSessionQuestions(prepared);
    setSessionAnswers([]);
    setSessionTimeMs(0);
    setRunKey((k) => k + 1);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handlePracticeWeakest(categoryId: string) {
    const count = db.questions.filter((q) => q.category === categoryId).length;
    const nextConfig: QuizConfig = {
      ...config,
      category: categoryId,
      count,
    };
    setConfig(nextConfig);
    startSession(nextConfig);
  }

  function handleResetStats() {
    const fresh = emptyStats();
    setStats(fresh);
    saveStats(fresh);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          className="brand"
          onClick={() => setScreen('setup')}
          title="Back to quiz setup"
        >
          <span className="brand-mark" aria-hidden="true">
            {'</>'}
          </span>
          <span className="brand-text">FE Interview Drill</span>
        </button>

        <div className="header-right">
          <span className="db-pill mono">
            {db.questions.length} Qs · {db.categories.length} topics
          </span>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </header>

      <main className="app-main">
        {screen === 'setup' && (
          <SetupScreen
            categories={db.categories}
            questions={db.questions}
            config={config}
            stats={stats}
            onChangeConfig={setConfig}
            onStart={() => startSession()}
            onResetStats={handleResetStats}
          />
        )}

        {screen === 'quiz' && sessionQuestions.length > 0 && (
          <QuizScreen
            key={runKey}
            questions={sessionQuestions}
            categoryMap={categoryMap}
            onComplete={handleComplete}
            onExit={() => setScreen('setup')}
          />
        )}

        {screen === 'results' && (
          <ResultsScreen
            questions={sessionQuestions}
            answers={sessionAnswers}
            totalTimeMs={sessionTimeMs}
            categoryMap={categoryMap}
            onRetryMissed={handleRetryMissed}
            onPracticeWeakest={handlePracticeWeakest}
            onRestartSame={() => startSession()}
            onBackToSetup={() => setScreen('setup')}
          />
        )}
      </main>
    </div>
  );
}
