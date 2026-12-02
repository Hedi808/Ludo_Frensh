import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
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
    <>
      <nav className="chapter-track" aria-label="Chapitres de la leçon">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.start}
            data-remote
            disabled={!ready}
            onClick={() => send({ type: 'jump', step: c.start })}
            aria-current={i === phase ? 'step' : undefined}
            aria-label={`${i + 1} ${c.name}`}
            title={c.name}
            className={i === phase ? 'current' : ''}
          >
            <i>{i < phase ? <Check /> : i + 1}</i>
            <span>{c.name}</span>
          </button>
        ))}
      </nav>
      <div className="step-arrows">
        <button
          className="hud-icon"
          aria-label="Étape précédente"
          data-remote
          disabled={!ready || step === 0}
          onClick={() => send({ type: 'previous' })}
        >
          <ChevronLeft />
        </button>
        <button
          className="hud-icon"
          aria-label="Étape suivante"
          data-remote
          disabled={!ready || step === LAST_STEP}
          onClick={() => send({ type: 'next' })}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  );
}
