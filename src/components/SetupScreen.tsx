import { useMemo } from 'react';
import type { Category, CategorySelection, Question, QuizConfig } from '../types';
import type { QuizStats } from '../utils/quiz';

interface SetupScreenProps {
  categories: Category[];
  questions: Question[];
  config: QuizConfig;
  stats: QuizStats;
  onChangeConfig: (next: QuizConfig) => void;
  onStart: () => void;
  onResetStats: () => void;
}

const PRESET_COUNTS = [5, 10, 20, 30, 50, 100];

export function SetupScreen({
  categories,
  questions,
  config,
  stats,
  onChangeConfig,
  onStart,
  onResetStats,
}: SetupScreenProps) {
  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      map.set(q.category, (map.get(q.category) ?? 0) + 1);
    }
    return map;
  }, [questions]);

  const maxAvailable =
    config.category === 'random'
      ? questions.length
      : (countsByCategory.get(config.category) ?? 0);

  const validPresets = PRESET_COUNTS.filter((n) => n <= maxAvailable);
  if (maxAvailable > 0 && !validPresets.includes(maxAvailable)) {
    validPresets.push(maxAvailable);
    validPresets.sort((a, b) => a - b);
  }

  const effectiveCount = Math.max(1, Math.min(config.count, maxAvailable));

  const selectedCategoryName =
    config.category === 'random'
      ? 'Random Mix (All Categories)'
      : (categories.find((c) => c.id === config.category)?.name ?? config.category);

  function selectCategory(category: CategorySelection) {
    const nextMax =
      category === 'random'
        ? questions.length
        : (countsByCategory.get(category) ?? 0);
    onChangeConfig({
      ...config,
      category,
      count: Math.max(1, Math.min(config.count, nextMax)),
    });
  }

  function pickSurpriseCategory() {
    if (categories.length === 0) return;
    const pool =
      categories.length > 1
        ? categories.filter((c) => c.id !== config.category)
        : categories;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    selectCategory(chosen.id);
  }

  const overallAccuracy =
    stats.totalAnswered > 0
      ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100)
      : null;

  return (
    <div className="setup-view">
      <section className="hero">
        <p className="eyebrow">Senior Frontend · React · 10+ YOE</p>
        <h1 className="hero-title">Interview Knowledge Check</h1>
        <p className="hero-subtitle">
          Practice with {questions.length} senior and staff-level multiple-choice
          questions across {categories.length} core frontend interview domains.
        </p>
      </section>

      {stats.sessionsCompleted > 0 && (
        <section className="stats-strip" aria-label="Study progress">
          <div className="stat-item">
            <span className="stat-label">Sessions</span>
            <span className="stat-value mono">{stats.sessionsCompleted}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Answered</span>
            <span className="stat-value mono">{stats.totalAnswered}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Accuracy</span>
            <span className="stat-value mono">{overallAccuracy}%</span>
          </div>
          {stats.lastScorePct !== null && (
            <div className="stat-item">
              <span className="stat-label">Last Score</span>
              <span className="stat-value mono">{stats.lastScorePct}%</span>
            </div>
          )}
          <button
            type="button"
            className="btn-link stats-reset"
            onClick={onResetStats}
          >
            Reset stats
          </button>
        </section>
      )}

      <div className="card setup-card">
        <div className="setup-section">
          <div className="section-header">
            <h2 className="section-title">1. Choose Category</h2>
            <button
              type="button"
              className="btn-ghost-sm"
              onClick={pickSurpriseCategory}
              title="Pick one random focused category"
            >
              Surprise category
            </button>
          </div>

          <div className="category-grid" role="radiogroup" aria-label="Quiz category">
            <button
              type="button"
              role="radio"
              aria-checked={config.category === 'random'}
              className={`cat-card cat-card-featured ${
                config.category === 'random' ? 'is-selected' : ''
              }`}
              onClick={() => selectCategory('random')}
            >
              <div className="cat-card-top">
                <span className="cat-name">Random Mix (All Categories)</span>
                <span className="cat-count mono">{questions.length} Qs</span>
              </div>
              <p className="cat-desc">
                Samples evenly across all {categories.length} categories for a realistic mock interview.
              </p>
            </button>

            {categories.map((cat) => {
              const count = countsByCategory.get(cat.id) ?? 0;
              const catStats = stats.byCategory[cat.id];
              const pct =
                catStats && catStats.answered > 0
                  ? Math.round((catStats.correct / catStats.answered) * 100)
                  : null;
              const isSelected = config.category === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`cat-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => selectCategory(cat.id)}
                >
                  <div className="cat-card-top">
                    <span className="cat-name">{cat.shortName}</span>
                    <span className="cat-count mono">{count}</span>
                  </div>
                  <p className="cat-desc">{cat.description}</p>
                  {pct !== null && (
                    <span className="cat-mastery mono" title={`${catStats.correct}/${catStats.answered} correct`}>
                      {pct}% accuracy
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="setup-divider" />

        <div className="setup-section">
          <div className="section-header">
            <h2 className="section-title">2. Number of Questions</h2>
            <span className="section-meta mono">
              {effectiveCount} / {maxAvailable} available
            </span>
          </div>

          <div className="count-controls">
            <div className="preset-row" role="group" aria-label="Question count presets">
              {validPresets.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`preset-btn mono ${effectiveCount === n ? 'is-selected' : ''}`}
                  onClick={() => onChangeConfig({ ...config, count: n })}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="slider-row">
              <input
                id="question-count-slider"
                type="range"
                min={1}
                max={maxAvailable}
                value={effectiveCount}
                onChange={(e) =>
                  onChangeConfig({ ...config, count: Number(e.target.value) })
                }
                aria-label="Custom question count"
                className="range-slider"
              />
              <input
                id="question-count-input"
                type="number"
                min={1}
                max={maxAvailable}
                value={effectiveCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    onChangeConfig({
                      ...config,
                      count: Math.max(1, Math.min(val, maxAvailable)),
                    });
                  }
                }}
                aria-label="Exact number of questions"
                className="count-input mono"
              />
            </div>
          </div>
        </div>

        <div className="setup-divider" />

        <div className="setup-footer">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={config.shuffleOptions}
              onChange={(e) =>
                onChangeConfig({ ...config, shuffleOptions: e.target.checked })
              }
            />
            <span>Shuffle answer options</span>
          </label>

          <button type="button" className="btn-primary btn-start" onClick={onStart}>
            <span>Start Quiz</span>
            <span className="btn-sub mono">
              {effectiveCount} Qs ·{' '}
              {config.category === 'random'
                ? 'Random'
                : (categories.find((c) => c.id === config.category)?.shortName ??
                  selectedCategoryName)}
            </span>
          </button>
        </div>
      </div>

      <p className="keyboard-hint">
        Shortcuts during quiz: <kbd>A</kbd>–<kbd>D</kbd> or <kbd>1</kbd>–<kbd>4</kbd> to answer ·{' '}
        <kbd>Enter</kbd> / <kbd>→</kbd> for next
      </p>
    </div>
  );
}
