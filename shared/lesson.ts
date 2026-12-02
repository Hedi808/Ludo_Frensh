import { initialMix, isBus, type Mix, type Bus, type Beat } from './studioMix.ts';
export const COLORS = ['rouge', 'bleu', 'jaune', 'vert'] as const;
export type Color = (typeof COLORS)[number];
export const WORDS: Record<Color, { example: string; prompt: string }> = {
  rouge: {
    example: 'Rouge comme une pomme.',
    prompt: 'Dites « rouge » en montrant le pot. Qui voit quelque chose de rouge dans la classe ?',
  },
  bleu: {
    example: 'Bleu comme le ciel.',
    prompt:
      'Montrez le ciel dans la fenêtre de Ludo. Invitez les enfants à répéter « bleu » avec vous.',
  },
  jaune: {
    example: 'Jaune comme le soleil.',
    prompt: 'Dessinez un soleil dans l’air. Dites « jaune », puis laissez la classe vous répondre.',
  },
  vert: {
    example: 'Vert comme une feuille.',
    prompt:
      'Montrez une feuille dans l’atelier. Demandez aux enfants de trouver du vert autour d’eux.',
  },
};
export const ROUNDS: readonly Color[] = ['bleu', 'vert', 'rouge', 'jaune'];
export const LAST_STEP = 9;
export const CHAPTERS = [
  { name: 'Introduction', start: 0 },
  { name: 'Découverte', start: 1 },
  { name: 'Jeu', start: 5 },
  { name: 'Bravo !', start: LAST_STEP },
] as const;
export type Outcome = 'waiting' | 'retry' | 'correct' | 'revealed';
export const PAINT_MS = 1950;
// Presentation landmarks on the existing stroke, not lesson transition timers.
export const PAINT_MARK_IN = 0.32,
  PAINT_MARK_OUT = 0.9;
export interface Stroke {
  color: Color;
  elapsed: number;
  since: number | null;
  take: number;
}
export const paintFraction = (stroke: Stroke | null, now: number) =>
  stroke
    ? Math.max(
        0,
        Math.min(
          1,
          (stroke.elapsed + (stroke.since === null ? 0 : Math.max(0, now - stroke.since))) /
            PAINT_MS,
        ),
      )
    : 0;
export const SHAPES: Record<Color, string> = {
  rouge: 'la pomme',
  bleu: 'le ciel',
  jaune: 'le soleil',
  vert: 'la feuille',
};
export interface Lesson {
  step: number;
  outcome: Outcome;
  choice: Color | null;
  muted: boolean;
  volume: number;
  spotlight: boolean;
  activity: 'guide' | 'paint' | 'review';
  pigment: Color | null;
  stroke: Stroke | null;
  paused: boolean;
  mix: Mix;
  calm: boolean;
  musicOn: boolean;
}
export type Voice = Color | `find-${Color}` | 'intro' | 'bravo' | 'again' | 'yes';
export type Cue =
  | { kind: 'voice'; clip: Voice }
  | { kind: 'celebrate' | 'chime' | 'paint' | 'stop' }
  | { kind: 'beat'; beat: Beat };
export type Command =
  | {
      type:
        | 'next'
        | 'previous'
        | 'pronounce'
        | 'reveal'
        | 'restart'
        | 'restartActivity'
        | 'celebrate'
        | 'spotlight'
        | 'mute'
        | 'demo'
        | 'review'
        | 'backToLesson'
        | 'applyPaint'
        | 'clearCanvas'
        | 'pause'
        | 'hideAnswer'
        | 'stopSound'
        | 'skip';
    }
  | { type: 'jump'; step: number }
  | { type: 'volume'; value: number }
  | { type: 'mix'; bus: Bus; value: number }
  | { type: 'calm' | 'music'; value: boolean }
  | { type: 'swatch'; color: Color };
export const initialLesson = (): Lesson => ({
  step: 0,
  outcome: 'waiting',
  choice: null,
  muted: false,
  volume: 0.8,
  spotlight: false,
  activity: 'guide',
  pigment: null,
  stroke: null,
  paused: false,
  mix: initialMix(),
  calm: false,
  musicOn: false,
});
export const isColor = (v: unknown): v is Color => COLORS.includes(v as Color);
export const chapterOf = (step: number) =>
  step === 0 ? 0 : step < 5 ? 1 : step < LAST_STEP ? 2 : 3;
export const isGame = (s: number) => chapterOf(s) === 2;
export const colorOf = (s: number): Color | null =>
  s >= 1 && s <= 4 ? COLORS[s - 1] : isGame(s) ? ROUNDS[s - 5] : null;
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const voiceOf = (s: number): Voice =>
  s === 0 ? 'intro' : s === LAST_STEP ? 'bravo' : isGame(s) ? `find-${colorOf(s)!}` : colorOf(s)!;
export const promptOf = (s: number) =>
  s === 0
    ? 'Saluez Ludo ensemble. Touchez un pot pour faire entendre son nom, puis commencez la découverte.'
    : s === LAST_STEP
      ? 'Reprenez les quatre mots avec les enfants. Quelle couleur aimeraient-ils utiliser pour peindre ?'
      : isGame(s)
        ? 'Lisez la question, puis laissez les enfants pointer ou répondre à voix haute. Touchez le pot qu’ils proposent.'
        : WORDS[colorOf(s)!].prompt;

/** The only progression rules. No renderer, socket, timers or automatic advance. */
export function applyCommand(s: Lesson, c: Command, now = 0): { state: Lesson; cues: Cue[] } {
  let state = s;
  const cues: Cue[] = [];
  const go = (n: number, force = false) => {
    const step = Math.max(0, Math.min(LAST_STEP, n));
    if (step === s.step && !force && s.activity === 'guide') return;
    state = {
      ...s,
      step,
      outcome: 'waiting',
      choice: null,
      spotlight: false,
      activity: 'guide',
      pigment: null,
      stroke: null,
    };
    if (step === LAST_STEP) cues.push({ kind: 'celebrate' });
  };
  switch (c.type) {
    case 'mix':
      if (isBus(c.bus) && Number.isFinite(c.value))
        state = { ...s, mix: { ...s.mix, [c.bus]: Math.max(0, Math.min(1, c.value)) } };
      break;
    case 'calm':
      state = { ...s, calm: c.value };
      break;
    case 'music':
      state = { ...s, musicOn: c.value };
      break;
    case 'skip':
      break; // A presentation beat only; the lesson and stroke remain unchanged.
    case 'demo':
      if (s.step >= 1 && s.step <= 4)
        state = { ...s, activity: 'paint', pigment: null, stroke: null };
      break;
    case 'review':
      state = { ...s, activity: 'review', pigment: null, stroke: null };
      break;
    case 'backToLesson':
      state = { ...s, activity: 'guide', pigment: null, stroke: null };
      break;
    case 'pause': {
      const paused = !s.paused;
      const stroke = s.stroke
        ? {
            ...s.stroke,
            elapsed: paintFraction(s.stroke, now) * PAINT_MS,
            since: paused ? null : now,
          }
        : null;
      state = { ...s, paused, stroke };
      if (paused) cues.push({ kind: 'stop' });
      else if (s.activity === 'paint' && stroke && stroke.elapsed < PAINT_MS)
        cues.push({ kind: 'paint' });
      break;
    }
    case 'stopSound':
      cues.push({ kind: 'stop' });
      break;
    case 'clearCanvas':
      if (s.activity === 'paint') state = { ...s, stroke: null };
      break;
    case 'applyPaint':
      if (s.activity === 'paint' && s.pigment && !s.paused) {
        state = {
          ...s,
          stroke: { color: s.pigment, elapsed: 0, since: now, take: (s.stroke?.take ?? 0) + 1 },
        };
        cues.push({ kind: 'paint' });
      }
      break;
    case 'hideAnswer':
      if (isGame(s.step) && s.outcome === 'revealed')
        state = { ...s, outcome: 'waiting', choice: null };
      break;
    case 'next':
      go(s.step + 1);
      break;
    case 'previous':
      go(s.step - 1);
      break;
    case 'jump':
      if (Number.isInteger(c.step)) go(c.step);
      break;
    case 'restart':
      go(0, true);
      break;
    case 'restartActivity':
      go(5, true);
      break;
    case 'spotlight':
      state = { ...s, spotlight: !s.spotlight };
      break;
    case 'mute':
      state = s.volume === 0 ? { ...s, muted: false, volume: 0.8 } : { ...s, muted: !s.muted };
      break;
    case 'volume':
      if (Number.isFinite(c.value))
        state = { ...s, volume: Math.max(0, Math.min(1, c.value)), muted: false };
      break;
    case 'celebrate':
      cues.push({ kind: 'celebrate' });
      break;
    case 'pronounce':
      cues.push({
        kind: 'voice',
        clip: s.activity !== 'guide' ? s.pigment || colorOf(s.step) || 'intro' : voiceOf(s.step),
      });
      break;
    case 'reveal':
      if (s.activity === 'guide' && isGame(s.step) && s.outcome !== 'correct') {
        state = { ...s, outcome: 'revealed', choice: colorOf(s.step) };
        cues.push({ kind: 'voice', clip: colorOf(s.step)! });
      }
      break;
    case 'swatch':
      if (!isColor(c.color)) break;
      if (!isGame(s.step) || s.activity !== 'guide') {
        state = { ...s, pigment: c.color };
        cues.push({ kind: 'voice', clip: c.color });
        break;
      }
      if (s.outcome === 'correct' || s.outcome === 'revealed') break;
      if (c.color === colorOf(s.step)) {
        state = { ...s, choice: c.color, outcome: 'correct' };
        cues.push({ kind: 'chime' }, { kind: 'voice', clip: 'yes' });
      } else {
        state = { ...s, choice: c.color, outcome: 'retry' };
        cues.push({ kind: 'voice', clip: 'again' });
      }
      break;
  }
  return { state, cues };
}

/** Socket payloads are untrusted even on a local network. */
export function isCommand(v: unknown): v is Command {
  if (!v || typeof v !== 'object' || !('type' in v) || typeof v.type !== 'string') return false;
  if (v.type === 'swatch') return 'color' in v && isColor(v.color);
  if (v.type === 'mix')
    return (
      'bus' in v &&
      isBus(v.bus) &&
      'value' in v &&
      typeof v.value === 'number' &&
      Number.isFinite(v.value) &&
      v.value >= 0 &&
      v.value <= 1
    );
  if (v.type === 'calm' || v.type === 'music') return 'value' in v && typeof v.value === 'boolean';
  if (v.type === 'jump')
    return (
      'step' in v && Number.isInteger(v.step) && Number(v.step) >= 0 && Number(v.step) <= LAST_STEP
    );
  if (v.type === 'volume')
    return 'value' in v && typeof v.value === 'number' && Number.isFinite(v.value);
  return [
    'next',
    'previous',
    'pronounce',
    'reveal',
    'restart',
    'restartActivity',
    'celebrate',
    'spotlight',
    'mute',
    'demo',
    'review',
    'backToLesson',
    'applyPaint',
    'clearCanvas',
    'pause',
    'hideAnswer',
    'stopSound',
    'skip',
  ].includes(String(v.type));
}
