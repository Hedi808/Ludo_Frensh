import { isGame, LAST_STEP, type Command, type Lesson } from './lesson.ts';
import type { BeatName } from './studioMix.ts';
/** Only executed on an accepted live command, never when sending a room snapshot. */
export function beatFor(s: Lesson, c: Command, n: Lesson): BeatName | null {
  if (c.type === 'skip') return 'skip';
  if (c.type === 'celebrate') return n.paused ? null : 'effort';
  if (s === n) return null;
  if (c.type === 'swatch')
    return n.activity === 'paint'
      ? 'dip'
      : n.activity !== 'guide' || !isGame(n.step)
        ? 'select'
        : n.outcome === 'correct'
          ? 'correct'
          : 'retry';
  if (c.type === 'applyPaint') return 'paint';
  if (c.type === 'clearCanvas' || c.type === 'hideAnswer') return 'clear';
  if (c.type === 'reveal') return 'reveal';
  if (
    s.step !== n.step ||
    s.activity !== n.activity ||
    c.type === 'restart' ||
    c.type === 'restartActivity'
  )
    return n.activity === 'paint'
      ? 'studio'
      : n.activity === 'review'
        ? 'revise'
        : n.step === 0
          ? 'welcome'
          : n.step === LAST_STEP
            ? 'finale'
            : isGame(n.step)
              ? 'ask'
              : 'word';
  return null;
}
