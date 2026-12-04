import { initialMix, isBus, type Mix, type Bus, type Beat } from './studioMix.ts';
import { isSubject, type Place, type Subject } from './subjects.ts';
import { isHue, pigments, type Hue } from './pigments.ts';
import { newDesk, isDeskCommand, type Desk, type DeskCommand } from './paper.ts';
import {
  newBook,
  bookTransition,
  bookVoice,
  drills,
  type BookCommand,
  type BookState,
  type AtlasVoice,
} from './book.ts';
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
  color: Hue;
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
  colorPage: 'nuancier' | 'chevalet' | 'cahier';
  desk: Desk;
  subject: Place;
  book: BookState;
  step: number;
  outcome: Outcome;
  choice: Color | null;
  muted: boolean;
  volume: number;
  spotlight: boolean;
  activity: 'guide' | 'paint' | 'review';
  pigment: Hue | null;
  stroke: Stroke | null;
  paused: boolean;
  mix: Mix;
  calm: boolean;
  musicOn: boolean;
}
export type StudioVoice = Color | `find-${Color}` | 'intro' | 'bravo' | 'again' | 'yes';
export type Voice = StudioVoice | AtlasVoice;
export type Cue =
  | { kind: 'voice'; clip: Voice }
  | { kind: 'celebrate' | 'chime' | 'paint' | 'stop' }
  | { kind: 'beat'; beat: Beat };
export type Command =
  | DeskCommand
  | { type: 'colorPage'; page: Lesson['colorPage'] }
  | BookCommand
  | { type: 'openSubject'; subject: Subject }
  | { type: 'home' }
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
  | { type: 'swatch'; color: Hue };
export const initialLesson = (subject: Place = 'accueil'): Lesson => ({
  colorPage: 'nuancier',
  desk: newDesk(),
  subject,
  book: newBook(),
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
// The four sculpted answer pots keep their studio voice keys. The other
// mixtures use the very same local name recording as the nuancier.
const pigmentVoice = (h: Hue): Voice =>
  isColor(h) ? h : `atlas/couleurs-mot-${pigments.findIndex((p) => p.id === h)}`;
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
  if (c.type === 'openSubject' || c.type === 'home') {
    const home = c.type === 'home';
    if (home ? s.subject === 'accueil' : s.subject !== 'accueil' || !isSubject(c.subject))
      return { state, cues };
    const subject = home ? 'accueil' : c.subject;
    state = {
      ...initialLesson(subject),
      desk: s.desk,
      book: {
        ...newBook(now, s.book.turn + 1),
        phase: subject === 'couleurs' ? 'discover' : 'intro',
      },
      volume: s.volume,
      muted: s.muted,
      mix: s.mix,
      calm: s.calm,
      musicOn: s.musicOn,
      paused: s.paused,
    };
    if (subject !== 'accueil') cues.push({ kind: 'voice', clip: bookVoice(subject, state.book) });
    return { state, cues };
  }
  if (c.type === 'colorPage') {
    if (s.subject !== 'couleurs' || c.page === s.colorPage) return { state, cues };
    state = {
      ...s,
      colorPage: c.page,
      spotlight: false,
      book: { ...s.book, turn: s.book.turn + 1 },
    };
    // Switching activities restores the existing page. Only a teaching
    // action (a new selection, a turn or explicit replay) announces its word.
    return { state, cues };
  }
  if (
    c.type === 'inkColor' ||
    c.type === 'inkSize' ||
    c.type === 'inkTool' ||
    c.type === 'inkTemplate'
  ) {
    if (s.subject === 'couleurs' && s.colorPage === 'cahier' && isDeskCommand(c)) {
      const patch =
        c.type === 'inkColor'
          ? { color: c.color }
          : c.type === 'inkSize'
            ? { size: c.size }
            : c.type === 'inkTool'
              ? { tool: c.tool }
              : { template: c.template };
      state = { ...s, desk: { ...s.desk, ...patch } };
    }
    return { state, cues };
  }
  if (
    (s.subject !== 'couleurs' || s.colorPage !== 'chevalet') &&
    ![
      'mix',
      'calm',
      'music',
      'skip',
      'pause',
      'stopSound',
      'spotlight',
      'mute',
      'volume',
      'celebrate',
    ].includes(c.type)
  ) {
    if (s.subject === 'couleurs' && s.colorPage === 'cahier') {
      if (c.type === 'restart')
        state = {
          ...s,
          colorPage: 'nuancier',
          book: { ...newBook(now, s.book.turn + 1), phase: 'discover' },
        };
      if (c.type === 'restart' || c.type === 'pronounce')
        cues.push({
          kind: 'voice',
          clip: bookVoice(
            'couleurs',
            c.type === 'restart'
              ? state.book
              : {
                  ...s.book,
                  phase: 'discover',
                  index: pigments.findIndex((p) => p.id === s.desk.color),
                },
          ),
        });
      return { state, cues };
    }
    if (c.type === 'pronounce')
      cues.push({
        kind: 'voice',
        clip: s.subject === 'accueil' ? 'atlas/accueil' : bookVoice(s.subject, s.book),
      });
    else if (
      s.subject !== 'accueil' &&
      (c.type === 'next' ||
        c.type === 'previous' ||
        c.type === 'restart' ||
        c.type === 'bookPick' ||
        c.type === 'bookMode' ||
        c.type === 'bookRandom')
    ) {
      const action: BookCommand | { type: 'next' | 'previous' | 'restart' } =
        c.type === 'bookPick' || c.type === 'bookMode' || c.type === 'bookRandom'
          ? c
          : { type: c.type };
      const book = bookTransition(s.subject, s.book, action, now);
      if (book !== s.book) {
        state = { ...s, book };
        if (book.phase === 'finish')
          cues.push({ kind: 'celebrate' }, { kind: 'voice', clip: bookVoice(s.subject, book) });
        else if (book.phase === 'practice' && c.type === 'bookPick') {
          if (book.result === 'retry') cues.push({ kind: 'voice', clip: 'again' });
          else if (book.result === 'correct')
            cues.push({ kind: 'chime' }, { kind: 'voice', clip: 'yes' });
          else cues.push({ kind: 'voice', clip: bookVoice(s.subject, book) });
        } else cues.push({ kind: 'voice', clip: bookVoice(s.subject, book) });
      }
    }
    return { state, cues };
  }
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
        clip:
          s.activity !== 'guide'
            ? s.pigment
              ? pigmentVoice(s.pigment)
              : colorOf(s.step) || 'intro'
            : voiceOf(s.step),
      });
      break;
    case 'reveal':
      if (s.activity === 'guide' && isGame(s.step) && s.outcome !== 'correct') {
        state = { ...s, outcome: 'revealed', choice: colorOf(s.step) };
        cues.push({ kind: 'voice', clip: colorOf(s.step)! });
      }
      break;
    case 'swatch':
      if (s.activity === 'paint' && isHue(c.color)) {
        state = { ...s, pigment: c.color }; // the in-flight or dry take stays on the paper
        cues.push({ kind: 'voice', clip: pigmentVoice(c.color) });
        break;
      }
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
  if (v.type === 'swatch') return 'color' in v && isHue(v.color);
  if (v.type.startsWith('ink')) return isDeskCommand(v);
  if (v.type === 'colorPage')
    return (
      'page' in v &&
      typeof v.page === 'string' &&
      ['nuancier', 'chevalet', 'cahier'].includes(v.page)
    );
  if (v.type === 'openSubject') return 'subject' in v && isSubject(v.subject);
  if (v.type === 'bookMode')
    return 'mode' in v && ['discover', 'finish', ...drills].some((m) => m === v.mode);
  if (v.type === 'bookPick')
    return (
      'subject' in v &&
      isSubject(v.subject) &&
      'turn' in v &&
      Number.isSafeInteger(v.turn) &&
      Number(v.turn) >= 0 &&
      'item' in v &&
      Number.isInteger(v.item) &&
      Number(v.item) >= 0 &&
      Number(v.item) < 26
    );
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
    'home',
    'bookRandom',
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
