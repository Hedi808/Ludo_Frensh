import { Brush, Check, Palette, RotateCcw, Undo2 } from 'lucide-react';
import { COLORS, SHAPES, colorOf, type Command, type Lesson } from '../../shared/lesson';
import { EaselPaints } from '../ui/EaselPaints';
export function PaintTools({
  s,
  live,
  send,
}: {
  s: Lesson;
  live: boolean;
  send: (c: Command) => void;
}) {
  const word = colorOf(s.step);
  if (s.activity === 'guide')
    return s.step >= 1 && s.step <= 4 ? (
      <button className="start-paint" disabled={!live} onClick={() => send({ type: 'demo' })}>
        <Brush /> Ouvrir la démonstration
      </button>
    ) : s.step === 9 || (s.step === 8 && ['correct', 'revealed'].includes(s.outcome)) ? (
      <button className="start-paint" disabled={!live} onClick={() => send({ type: 'review' })}>
        <Palette />
        Réviser les couleurs
      </button>
    ) : null;
  return (
    <section
      className="remote-answers painting-tools"
      aria-label={s.activity === 'paint' ? 'Démonstration' : 'Révision'}
    >
      <h3>{s.activity === 'paint' ? 'Couleur du pinceau' : 'Réécouter un mot'}</h3>
      {s.activity === 'paint' ? (
        <EaselPaints
          phone
          current={s.pigment}
          ready={live}
          choose={(color) => send({ type: 'swatch', color })}
        />
      ) : (
        <div>
          {COLORS.map((c) => (
            <button
              key={c}
              className={`answer-color color-${c}`}
              aria-pressed={s.pigment === c}
              disabled={!live}
              onClick={() => send({ type: 'swatch', color: c })}
            >
              {s.pigment === c && <Check size={14} />} {c}
            </button>
          ))}
        </div>
      )}
      {s.activity === 'paint' && (
        <div className="paint-tools-actions">
          <button
            className="btn primary"
            disabled={!live || !s.pigment || s.paused}
            onClick={() => send({ type: 'applyPaint' })}
          >
            <Brush />
            {s.stroke ? 'Repeindre' : `Peindre ${SHAPES[word!]}`}
          </button>
          <button
            className="icon-btn"
            aria-label="Effacer la toile"
            disabled={!live || !s.stroke}
            onClick={() => send({ type: 'clearCanvas' })}
          >
            <RotateCcw />
          </button>
        </div>
      )}
      <button
        className="back-guide"
        disabled={!live}
        onClick={() => send({ type: 'backToLesson' })}
      >
        <Undo2 />
        Retour à la leçon
      </button>
    </section>
  );
}
