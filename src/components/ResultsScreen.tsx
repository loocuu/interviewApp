import { useMemo, useState } from 'react';
import type { AnswerRecord, Category, PreparedQuestion } from '../types';
import { formatDuration } from '../utils/quiz';
import { RichText } from './RichText';

interface ResultsScreenProps {
  questions: PreparedQuestion[];
  answers: AnswerRecord[];
  totalTimeMs: number;
  categoryMap: Map<string, Category>;
  onRetryMissed: () => void;
  onPracticeWeakest: (categoryId: string) => void;
  onRestartSame: () => void;
  onBackToSetup: () => void;
}

type ReviewFilter = 'all' | 'missed' | 'correct';

export function ResultsScreen({
  questions,
  answers,
  totalTimeMs,
  categoryMap,
  onRetryMissed,
  onPracticeWeakest,
  onRestartSame,
  onBackToSetup,
}: ResultsScreenProps) {
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const answerById = useMemo(
    () => new Map(answers.map((a) => [a.questionId, a])),
    [answers]
  );

  const totalCorrect = answers.filter((a) => a.isCorrect).length;
  const totalCount = questions.length;
  const scorePct = totalCount > 0 ? Math.round((totalCorrect / totalCount) * 100) : 0;
  const missedCount = totalCount - totalCorrect;
  const avgMs = totalCount > 0 ? totalTimeMs / totalCount : 0;

  const breakdown = useMemo(() => {
    const map = new Map<string, { categoryId: string; correct: number; total: number }>();
    for (const q of questions) {
      const entry = map.get(q.category) ?? { categoryId: q.category, correct: 0, total: 0 };
      entry.total++;
      if (answerById.get(q.id)?.isCorrect) entry.correct++;
      map.set(q.category, entry);
    }
    return Array.from(map.values()).sort(
      (a, b) => a.correct / a.total - b.correct / b.total
    );
  }, [questions, answerById]);

  const weakestCategory =
    breakdown.length > 0 && breakdown[0].correct < breakdown[0].total
      ? breakdown[0]
      : null;

  const filteredQuestions = questions.filter((q) => {
    const rec = answerById.get(q.id);
    if (filter === 'missed') return !rec?.isCorrect;
    if (filter === 'correct') return Boolean(rec?.isCorrect);
    return true;
  });

  const verdict =
    scorePct >= 90
      ? 'Interview-ready signal.'
      : scorePct >= 75
        ? 'Solid senior footing — tighten a couple gaps.'
        : scorePct >= 55
          ? 'Good warm-up — review the missed explanations below.'
          : 'Great baseline — target the weakest categories next.';

  return (
    <div className="results-view">
      <section className="card results-summary">
        <div className="summary-top">
          <div>
            <p className="eyebrow">Session Complete</p>
            <h1 className="results-title">{scorePct}%</h1>
            <p className="results-verdict">{verdict}</p>
          </div>

          <div className="summary-metrics">
            <div className="metric-box">
              <span className="metric-label">Score</span>
              <span className="metric-value mono">
                {totalCorrect}/{totalCount}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">Total Time</span>
              <span className="metric-value mono">{formatDuration(totalTimeMs)}</span>
            </div>
            <div className="metric-box">
              <span className="metric-label">Avg / Q</span>
              <span className="metric-value mono">{formatDuration(avgMs)}</span>
            </div>
          </div>
        </div>

        <div className="results-actions">
          {missedCount > 0 && (
            <button type="button" className="btn-primary" onClick={onRetryMissed}>
              Retry Missed ({missedCount})
            </button>
          )}
          {weakestCategory && breakdown.length > 1 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onPracticeWeakest(weakestCategory.categoryId)}
            >
              Drill {categoryMap.get(weakestCategory.categoryId)?.shortName ?? weakestCategory.categoryId}
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onRestartSame}>
            New Quiz (Same Setup)
          </button>
          <button type="button" className="btn-ghost" onClick={onBackToSetup}>
            Change Settings
          </button>
        </div>
      </section>

      {breakdown.length > 1 && (
        <section className="card breakdown-card">
          <h2 className="section-title">Category Breakdown</h2>
          <div className="breakdown-list">
            {breakdown.map((row) => {
              const pct = Math.round((row.correct / row.total) * 100);
              const cat = categoryMap.get(row.categoryId);
              return (
                <div key={row.categoryId} className="breakdown-row">
                  <div className="breakdown-label">
                    <span>{cat?.shortName ?? row.categoryId}</span>
                    <span className="mono">
                      {row.correct}/{row.total} ({pct}%)
                    </span>
                  </div>
                  <div className="breakdown-track">
                    <div
                      className={`breakdown-fill ${
                        pct === 100 ? 'is-great' : pct >= 60 ? 'is-mid' : 'is-low'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="review-section">
        <div className="review-header">
          <h2 className="section-title">Answer Review</h2>
          <div className="filter-pills" role="tablist" aria-label="Filter reviewed answers">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`pill-btn ${filter === 'all' ? 'is-selected' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({totalCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'missed'}
              className={`pill-btn ${filter === 'missed' ? 'is-selected' : ''}`}
              onClick={() => setFilter('missed')}
            >
              Missed ({missedCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'correct'}
              className={`pill-btn ${filter === 'correct' ? 'is-selected' : ''}`}
              onClick={() => setFilter('correct')}
            >
              Correct ({totalCorrect})
            </button>
          </div>
        </div>

        <div className="review-list">
          {filteredQuestions.map((q) => {
            const rec = answerById.get(q.id);
            const isCorrect = Boolean(rec?.isCorrect);
            const cat = categoryMap.get(q.category);
            const userAnswer =
              rec !== undefined ? q.displayOptions[rec.selectedDisplayIndex] : '—';
            const correctAnswer = q.displayOptions[q.displayCorrectIndex];

            return (
              <article
                key={q.id}
                className={`card review-item ${isCorrect ? 'is-correct' : 'is-incorrect'}`}
              >
                <div className="question-meta">
                  <span className={`review-status mono ${isCorrect ? 'is-correct' : 'is-incorrect'}`}>
                    {isCorrect ? '✓ Correct' : '✕ Missed'}
                  </span>
                  <span className="badge badge-category">{cat?.shortName ?? q.category}</span>
                  <span className="badge badge-difficulty">{q.difficulty}</span>
                </div>

                <h3 className="review-question">
                  <RichText text={q.question} />
                </h3>

                {q.code && (
                  <pre className="code-block">
                    <code>{q.code}</code>
                  </pre>
                )}

                <div className="review-answers">
                  {!isCorrect && (
                    <div className="review-answer-row is-wrong">
                      <span className="review-answer-label">Your answer:</span>
                      <span>
                        <RichText text={userAnswer} />
                      </span>
                    </div>
                  )}
                  <div className="review-answer-row is-right">
                    <span className="review-answer-label">Correct answer:</span>
                    <span>
                      <RichText text={correctAnswer} />
                    </span>
                  </div>
                </div>

                <p className="review-explanation">
                  <RichText text={q.explanation} />
                </p>
                <a
                  href={q.readMore.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="read-more-link"
                >
                  <span>Read more: {q.readMore.title}</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </article>
            );
          })}

          {filteredQuestions.length === 0 && (
            <div className="card empty-state">
              No questions match this filter.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
