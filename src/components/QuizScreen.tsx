import { useEffect, useRef, useState } from 'react';
import type { AnswerRecord, Category, PreparedQuestion } from '../types';
import { RichText } from './RichText';

interface QuizScreenProps {
  questions: PreparedQuestion[];
  categoryMap: Map<string, Category>;
  onComplete: (answers: AnswerRecord[], totalTimeMs: number) => void;
  onExit: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizScreen({
  questions,
  categoryMap,
  onComplete,
  onExit,
}: QuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const questionStartRef = useRef<number>(Date.now());
  const sessionStartRef = useRef<number>(Date.now());

  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedIndex !== null;
  const isLast = currentIndex === questions.length - 1;
  const category = categoryMap.get(currentQuestion.category);

  const correctSoFar = answers.filter((a) => a.isCorrect).length;
  const progressPct = ((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100;

  function handleSelect(optionIdx: number) {
    if (isAnswered) return;
    const now = Date.now();
    const elapsed = now - questionStartRef.current;
    const isCorrect = optionIdx === currentQuestion.displayCorrectIndex;
    setSelectedIndex(optionIdx);
    setAnswers((prev) => [
      ...prev,
      {
        questionId: currentQuestion.id,
        selectedDisplayIndex: optionIdx,
        isCorrect,
        timeMs: elapsed,
      },
    ]);
  }

  function handleNext() {
    if (!isAnswered) return;
    if (isLast) {
      onComplete(answers, Date.now() - sessionStartRef.current);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setSelectedIndex(null);
    questionStartRef.current = Date.now();
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (!isAnswered) {
        const key = e.key.toLowerCase();
        const letterMap: Record<string, number> = {
          '1': 0,
          a: 0,
          '2': 1,
          b: 1,
          '3': 2,
          c: 2,
          '4': 3,
          d: 3,
        };
        if (key in letterMap) {
          e.preventDefault();
          handleSelect(letterMap[key]);
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight' || e.key === ' ') {
        // Avoid double-triggering when focus is already on the Next button
        if (target?.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) {
          return;
        }
        e.preventDefault();
        handleNext();
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="quiz-view">
      <div className="quiz-topbar">
        <button type="button" className="btn-ghost-sm" onClick={onExit}>
          ← Exit
        </button>
        <div className="quiz-counter mono">
          Question <strong>{currentIndex + 1}</strong> / {questions.length}
        </div>
        <div className="quiz-score-pill mono" title="Correct answers so far">
          ✓ {correctSoFar}/{answers.length}
        </div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={Math.round(progressPct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Quiz progress"
      >
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      <article className="card question-card" key={currentQuestion.id}>
        <div className="question-meta">
          <span className="badge badge-category">
            {category?.shortName ?? currentQuestion.category}
          </span>
          <span
            className={`badge badge-difficulty ${
              currentQuestion.difficulty === 'staff' ? 'is-staff' : ''
            }`}
          >
            {currentQuestion.difficulty}
          </span>
          <div className="question-meta-right">
            <a
              href={currentQuestion.readMore.url}
              target="_blank"
              rel="noopener noreferrer"
              className="meta-docs-link mono"
              title="Open reference documentation in a new tab"
            >
              Docs <span aria-hidden="true">↗</span>
            </a>
            <span className="question-id mono">{currentQuestion.id}</span>
          </div>
        </div>

        <h2 className="question-text">
          <RichText text={currentQuestion.question} />
        </h2>

        {currentQuestion.code && (
          <pre className="code-block">
            <code>{currentQuestion.code}</code>
          </pre>
        )}

        <div className="options-list" role="group" aria-label="Answer options">
          {currentQuestion.displayOptions.map((option, idx) => {
            const isSelected = selectedIndex === idx;
            const isCorrectOpt = idx === currentQuestion.displayCorrectIndex;

            let stateClass = '';
            let statusTag: string | null = null;
            if (isAnswered) {
              if (isCorrectOpt) {
                stateClass = 'is-correct';
                statusTag = 'Correct';
              } else if (isSelected && !isCorrectOpt) {
                stateClass = 'is-incorrect';
                statusTag = 'Your answer';
              } else {
                stateClass = 'is-muted';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                className={`option-btn ${stateClass}`}
                onClick={() => handleSelect(idx)}
                disabled={isAnswered}
                aria-pressed={isSelected}
              >
                <span className="option-letter mono">{OPTION_LETTERS[idx]}</span>
                <span className="option-text">
                  <RichText text={option} />
                </span>
                {statusTag && (
                  <span className="option-status mono">{statusTag}</span>
                )}
              </button>
            );
          })}
        </div>

        {isAnswered && (
          <div
            className={`explanation-box ${
              selectedIndex === currentQuestion.displayCorrectIndex
                ? 'is-correct'
                : 'is-incorrect'
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="explanation-header">
              <strong>
                {selectedIndex === currentQuestion.displayCorrectIndex
                  ? 'Correct'
                  : `Incorrect — Answer is ${OPTION_LETTERS[currentQuestion.displayCorrectIndex]}`}
              </strong>
              <div className="tag-list">
                {currentQuestion.tags.map((tag) => (
                  <span key={tag} className="tag-chip mono">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
            <p className="explanation-text">
              <RichText text={currentQuestion.explanation} />
            </p>
            <a
              href={currentQuestion.readMore.url}
              target="_blank"
              rel="noopener noreferrer"
              className="read-more-link"
            >
              <span>Read more: {currentQuestion.readMore.title}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
        )}

        <div className="question-footer">
          <span className="footer-hint">
            {isAnswered ? (
              <>
                Press <kbd>Enter</kbd> to {isLast ? 'view results' : 'continue'}
              </>
            ) : (
              <>
                Press <kbd>A</kbd>–<kbd>D</kbd> or click an option
              </>
            )}
          </span>
          <button
            type="button"
            className="btn-primary"
            disabled={!isAnswered}
            onClick={handleNext}
          >
            {isLast ? 'See Results' : 'Next Question →'}
          </button>
        </div>
      </article>
    </div>
  );
}
