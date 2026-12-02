import { AudioLines, Check, Volume2 } from 'lucide-react';
import { COLORS, colorOf, isGame, type Color, type Lesson, type Voice } from '../../shared/lesson';
import { focusStudio } from '../studio/input';
export const POT_X = [18.938, 39.646, 60.354, 81.062];
export function PaintPalette({
  lesson: s,
  say,
  ready,
  choose,
}: {
  lesson: Lesson;
  say: Voice | null;
  ready: boolean;
  choose: (c: Color) => void;
}) {
  const game = isGame(s.step) && s.activity === 'guide',
    done = game && ['correct', 'revealed'].includes(s.outcome);
  return (
    <section className="bench-labels" aria-label="Notre palette">
      {COLORS.map((c, i) => {
        const selected =
          (game ? s.choice : s.pigment || (s.activity === 'guide' ? colorOf(s.step) : null)) === c;
        return (
          <button
            key={c}
            data-remote
            data-color={c}
            data-testid={`swatch-${c}`}
            style={{ left: `${POT_X[i]}%` }}
            className={`swatch color-${c} ${selected ? 'selected' : ''} ${say === c ? 'playing' : ''}`}
            aria-label={`${game || s.activity === 'paint' ? 'Choisir' : 'Écouter'} ${c}`}
            disabled={!ready || done}
            aria-pressed={selected}
            onFocus={() => focusStudio(c)}
            onBlur={() => focusStudio(null)}
            onPointerEnter={() => focusStudio(c)}
            onPointerLeave={() => focusStudio(null)}
            onClick={() => choose(c)}
          >
            <i className="label-pin" />
            <span>{c}</span>
            {done && selected ? (
              <Check />
            ) : say === c ? (
              <AudioLines />
            ) : game || s.activity === 'paint' ? (
              <span className="choice-mark" />
            ) : (
              <Volume2 />
            )}
          </button>
        );
      })}
    </section>
  );
}
