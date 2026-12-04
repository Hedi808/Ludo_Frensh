import { AudioLines, Check, Volume2 } from 'lucide-react';
import { Fragment, type CSSProperties } from 'react';
import { paintBox } from '../../shared/pigments';
import { COLORS, colorOf, isGame, type Color, type Lesson, type Voice } from '../../shared/lesson';
import { controlId, focusStudio, POT_X } from '../studio/input';
import { PlateLabel } from '../studio/PlateLabel';
export function PaintPalette({
  lesson: s,
  say,
  illustrated,
  ready,
  choose,
}: {
  lesson: Lesson;
  say: Voice | null;
  illustrated: boolean;
  ready: boolean;
  choose: (c: Color) => void;
}) {
  const game = isGame(s.step) && s.activity === 'guide',
    done = game && ['correct', 'revealed'].includes(s.outcome);
  return (
    <section className="bench-labels" aria-label="Notre palette">
      {COLORS.map((c) => {
        const selected =
          (game ? s.choice : s.pigment || (s.activity === 'guide' ? colorOf(s.step) : null)) === c;
        return (
          <Fragment key={c}>
            <button
              id={controlId(c)}
              data-remote
              data-color={c}
              data-testid={`swatch-${c}`}
              style={{ left: `${POT_X[c]}%`, '--pigment': paintBox[c].hex } as CSSProperties}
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
            {illustrated && <PlateLabel target={c} />}
          </Fragment>
        );
      })}
    </section>
  );
}
