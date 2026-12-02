import { AudioLines, Check, Ear, Hand, Volume2 } from 'lucide-react';
import { COLORS, colorOf, isGame, type Color, type Lesson, type Voice } from '../../shared/lesson';

export function PaintPalette({
  lesson,
  say,
  ready,
  choose,
}: {
  lesson: Lesson;
  say: Voice | null;
  ready: boolean;
  choose: (color: Color) => void;
}) {
  const game = isGame(lesson.step);
  const solved = game && ['correct', 'revealed'].includes(lesson.outcome);
  return (
    <section className="palette-section" aria-labelledby="palette-title">
      <div className="palette-heading">
        <h2 id="palette-title">Notre palette</h2>
        <span>
          {solved ? <Check /> : game ? <Hand /> : <Ear />}
          {solved
            ? lesson.outcome === 'revealed'
              ? 'Réponse révélée'
              : 'Bonne réponse !'
            : game
              ? 'Choisissez un pot'
              : 'Touchez pour écouter'}
        </span>
      </div>
      <div className="swatches">
        {COLORS.map((c) => {
          const selected = game ? lesson.choice === c : colorOf(lesson.step) === c;
          const active = say === c;
          const checked = selected && solved;
          return (
            <button
              key={c}
              data-remote
              data-testid={`swatch-${c}`}
              className={`swatch color-${c} ${selected ? 'selected' : ''} ${active ? 'playing' : ''} ${lesson.outcome === 'retry' && selected ? 'try-again' : ''}`}
              aria-label={game ? `Choisir ${c}` : `Écouter ${c}`}
              disabled={!ready || solved || (!game && (lesson.muted || lesson.volume === 0))}
              onClick={() => choose(c)}
            >
              <span className="pot-picture">
                <img alt="" draggable="false" src={`/art/pot-${c}.webp`} />
              </span>
              <span className="swatch-word">{c}</span>
              <span className="swatch-sound">
                {checked ? (
                  <Check />
                ) : active ? (
                  <AudioLines />
                ) : game ? (
                  <span className="choice-dot" />
                ) : (
                  <Volume2 />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
