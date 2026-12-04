import type { Color } from '../../shared/lesson';
import { controlId, POT_X } from './input';

// Native labels for the existing lesson buttons. The paths follow the pot lid/body
// and the four corners of the paper on the 1920×1080 Blender plate. The browser
// transforms the paths with the lens (including its painting zoom and fullscreen).
const potOutline =
  'M90 2 C134 2 164 12 164 30 Q164 39 158 44 Q176 55 176 77 L173 140 Q170 171 90 172 Q10 171 7 141 L4 79 Q4 57 22 44 Q16 38 17 29 C18 13 50 2 90 2Z';
const sheetOutline =
  'M4 2 L337 15 Q340 15 340 20 L339 363 Q339 367 335 366 L4 353 Q1 353 1 348 L1 8 Q1 3 4 2Z';

export function PlateLabel({ target }: { target: Color | 'canvas' }) {
  const sheet = target === 'canvas';
  return (
    <label
      className={`plate-label ${sheet ? 'plate-sheet' : 'plate-pot'}`}
      style={sheet ? undefined : { left: `${POT_X[target]}%` }}
      htmlFor={controlId(target)}
      data-studio-label=""
      aria-hidden="true"
    >
      <svg viewBox={sheet ? '0 0 342 368' : '0 0 180 174'} focusable="false">
        <path d={sheet ? sheetOutline : potOutline} />
      </svg>
    </label>
  );
}
