import type { Category, PreparedQuestion, Question, QuizConfig } from '../types';

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function prepareQuestion(question: Question, shuffleOptions: boolean): PreparedQuestion {
  const indices = [0, 1, 2, 3];
  const optionOrder = shuffleOptions ? shuffleArray(indices) : indices;
  const displayOptions = optionOrder.map((idx) => question.options[idx]);
  const displayCorrectIndex = optionOrder.indexOf(question.correctIndex);

  return {
    ...question,
    optionOrder,
    displayOptions,
    displayCorrectIndex,
  };
}

export function buildQuizSession(
  allQuestions: Question[],
  config: QuizConfig
): PreparedQuestion[] {
  const pool =
    config.category === 'random'
      ? allQuestions
      : allQuestions.filter((q) => q.category === config.category);

  const count = Math.max(1, Math.min(config.count, pool.length));

  // For mixed ("random") quizzes, sample balanced across categories when possible
  let selected: Question[];
  if (config.category === 'random' && count < pool.length) {
    const byCategory = new Map<string, Question[]>();
    for (const q of shuffleArray(pool)) {
      const list = byCategory.get(q.category) ?? [];
      list.push(q);
      byCategory.set(q.category, list);
    }
    const buckets = shuffleArray(Array.from(byCategory.values()));
    selected = [];
    let round = 0;
    while (selected.length < count) {
      let addedAny = false;
      for (const bucket of buckets) {
        if (round < bucket.length && selected.length < count) {
          selected.push(bucket[round]);
          addedAny = true;
        }
      }
      if (!addedAny) break;
      round++;
    }
    selected = shuffleArray(selected);
  } else {
    selected = shuffleArray(pool).slice(0, count);
  }

  return selected.map((q) => prepareQuestion(q, config.shuffleOptions));
}

export function getCategoryMap(categories: Category[]): Map<string, Category> {
  return new Map(categories.map((c) => [c.id, c]));
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

export interface QuizStats {
  totalAnswered: number;
  totalCorrect: number;
  sessionsCompleted: number;
  lastScorePct: number | null;
  lastCategoryLabel: string | null;
  byCategory: Record<string, { answered: number; correct: number }>;
}

const STATS_KEY = 'fe-quiz-stats-v1';

export function loadStats(): QuizStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw) as Partial<QuizStats>;
    return {
      totalAnswered: parsed.totalAnswered ?? 0,
      totalCorrect: parsed.totalCorrect ?? 0,
      sessionsCompleted: parsed.sessionsCompleted ?? 0,
      lastScorePct: parsed.lastScorePct ?? null,
      lastCategoryLabel: parsed.lastCategoryLabel ?? null,
      byCategory: parsed.byCategory ?? {},
    };
  } catch {
    return emptyStats();
  }
}

export function saveStats(stats: QuizStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota/privacy failures
  }
}

export function emptyStats(): QuizStats {
  return {
    totalAnswered: 0,
    totalCorrect: 0,
    sessionsCompleted: 0,
    lastScorePct: null,
    lastCategoryLabel: null,
    byCategory: {},
  };
}
