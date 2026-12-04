import {
  colorOf,
  isColor,
  isGame,
  paintFraction,
  PAINT_MARK_IN,
  PAINT_MARK_OUT,
  type Color,
  type Lesson,
  type Voice,
} from '../../shared/lesson';
import type { Beat } from '../../shared/studioMix';
import type { Target } from './input';
export type Gesture =
  | 'idle'
  | 'wave'
  | 'point'
  | 'listen'
  | 'invite'
  | 'think'
  | 'paint'
  | 'sign'
  | 'cheer'
  | 'bow'
  | 'encourage'
  | 'look';
export type Expression =
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'thinking'
  | 'encouraging'
  | 'surprised'
  | 'celebrating'
  | 'attentive';
export const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};
// Dip, carry, then mark the sheet. The server still owns the full 1950-ms clock.
export const painted = (p: number) =>
  smooth((p - PAINT_MARK_IN) / (PAINT_MARK_OUT - PAINT_MARK_IN));
export function direct(
  s: Lesson,
  beat: Beat | null,
  now: number,
  voice: Voice | null,
  hover: Target,
  quiet: boolean,
) {
  const age = beat ? Math.max(0, (now - beat.at) / 1000) : Infinity,
    p = paintFraction(s.stroke, now);
  const active = s.activity === 'paint' && !!s.stroke && p < 1;
  const discovery = s.step >= 1 && s.step <= 4;
  // A pending question never uses colorOf(step) for gaze, costume, or highlighting.
  const target: Color | 'canvas' | 'audience' = active
    ? 'canvas'
    : hover ||
      (s.pigment ? (isColor(s.pigment) ? s.pigment : 'canvas') : null) ||
      (s.activity === 'guide' && discovery ? colorOf(s.step) : null) ||
      'audience';
  let gesture: Gesture = 'idle',
    expression: Expression = 'neutral';
  if (s.paused || beat?.name === 'skip')
    return { gesture, expression, focus: 'audience' as const, age, p };
  if (active) {
    gesture = 'paint';
    expression = p < 0.23 ? 'curious' : 'attentive';
  } else if (beat?.name === 'paint' && age < 2.85 && s.stroke) {
    gesture = 'sign';
    expression = 'happy';
  } else if (
    (beat?.name === 'correct' || beat?.name === 'effort' || beat?.name === 'finale') &&
    age < (beat.name === 'finale' ? 2.4 : 1.65)
  ) {
    gesture = beat.name === 'finale' ? 'bow' : 'cheer';
    expression = age < 0.18 ? 'surprised' : 'celebrating';
  } else if (beat?.name === 'retry' && age < 1.9) {
    gesture = 'encourage';
    expression = 'encouraging';
  } else if (
    (beat?.name === 'word' ||
      beat?.name === 'dip' ||
      beat?.name === 'select' ||
      beat?.name === 'reveal') &&
    age < 1.25
  ) {
    gesture = 'point';
    expression = 'curious';
  } else if (voice) {
    gesture = 'listen';
    expression = 'attentive';
  } else if (hover) {
    gesture = 'look';
    expression = 'curious';
  } else if (beat?.name === 'welcome' && age < 2.1) {
    gesture = 'wave';
    expression = 'happy';
  } else if (
    (beat?.name === 'word' ||
      beat?.name === 'select' ||
      beat?.name === 'dip' ||
      beat?.name === 'reveal') &&
    age < 2.45
  ) {
    gesture = age < 1.25 ? 'point' : 'invite';
    expression = age < 1.25 ? 'curious' : 'attentive';
  } else if (isGame(s.step) && s.activity === 'guide' && s.outcome === 'waiting') {
    gesture = beat?.name === 'ask' && age < 1.45 ? 'think' : 'listen';
    expression = gesture === 'think' ? 'thinking' : 'attentive';
  } else if (beat?.name === 'revise' && age < 1.45) {
    gesture = 'invite';
    expression = 'happy';
  }
  const focus =
    gesture === 'paint' || gesture === 'sign'
      ? 'canvas'
      : gesture === 'point' && beat?.name === 'reveal' && s.outcome === 'revealed'
        ? s.choice || 'audience'
        : gesture === 'look' || gesture === 'point'
          ? target
          : 'audience';
  return { gesture, expression, focus, age, p, quiet };
}
