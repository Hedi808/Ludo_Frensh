import { ArrowLeft, Brush, Palette } from 'lucide-react';
import { colorOf, SHAPES, type Command, type Lesson } from '../../shared/lesson';
import { paintBox } from '../../shared/pigments';
import { EaselPaints } from '../ui/EaselPaints';
import './easel-desk.css';

export function EaselDesk({
  s,
  ready,
  send,
  prompt,
}: {
  s: Lesson;
  ready: boolean;
  send: (c: Command) => void;
  prompt: string;
}) {
  return (
    <section className="easel-desk" aria-label="Palette du chevalet">
      <header>
        <div className="paint-imprint">
          <Palette aria-hidden="true" /> Chevalet de Ludo <span>17 teintes</span>
        </div>
        <h1>Peignons {SHAPES[colorOf(s.step)!]} !</h1>
      </header>
      <EaselPaints
        current={s.pigment}
        ready={ready}
        choose={(color) => send({ type: 'swatch', color })}
      />
      <footer>
        <div className="easel-status">
          <strong>{s.pigment ? `Pinceau : ${paintBox[s.pigment].word}` : 'Pinceau prêt'}</strong>
          <span role="status">{prompt}</span>
        </div>
        <div className="easel-actions">
          <button
            type="button"
            data-remote
            disabled={!ready || !s.pigment || s.paused}
            onClick={() => send({ type: 'applyPaint' })}
          >
            <Brush />
            {s.stroke ? 'Repeindre' : 'Peindre'}
          </button>
          <button
            type="button"
            data-remote
            disabled={!ready}
            onClick={() => send({ type: 'backToLesson' })}
          >
            <ArrowLeft />
            Retour
          </button>
        </div>
      </footer>
    </section>
  );
}
