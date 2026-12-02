import { Check, ChevronLeft, ChevronRight, Route } from 'lucide-react';
import { CHAPTERS, LAST_STEP, chapterOf, type Command } from '../../shared/lesson';
export function LessonPath({
  step,
  send,
  ready,
}: {
  step: number;
  send: (c: Command) => void;
  ready: boolean;
}) {
  const phase = chapterOf(step);
  return (
    <footer className="lesson-footer">
      <div className="footer-inner page-width">
        <div className="path-label">
          <Route />
          <span>Parcours</span>
        </div>
        <nav className="lesson-path" aria-label="Chapitres de la leçon">
          {CHAPTERS.map((c, i) => (
            <div key={c.start} className="path-item">
              {i > 0 && (
                <span className={`path-line ${i <= phase ? 'done' : ''}`} aria-hidden="true" />
              )}
              <button
                data-remote
                disabled={!ready}
                onClick={() => send({ type: 'jump', step: c.start })}
                className={`chapter ${i === phase ? 'current' : i < phase ? 'past' : ''}`}
                aria-current={i === phase ? 'step' : undefined}
              >
                <span className="chapter-number">{i < phase ? <Check size={14} /> : i + 1}</span>
                <span>{c.name}</span>
              </button>
            </div>
          ))}
        </nav>
        <div className="page-arrows">
          <button
            className="icon-btn"
            data-remote
            aria-label="Étape précédente"
            disabled={!ready || step === 0}
            onClick={() => send({ type: 'previous' })}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon-btn next-arrow"
            data-remote
            aria-label="Étape suivante"
            disabled={!ready || step === LAST_STEP}
            onClick={() => send({ type: 'next' })}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
    </footer>
  );
}
