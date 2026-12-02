export const BUSES = ['narration', 'effects', 'ambience', 'music'] as const;
export type Bus = (typeof BUSES)[number];
export type Mix = Record<Bus, number>;
export const initialMix = (): Mix => ({ narration: 1, effects: 0.65, ambience: 0, music: 0.3 });
export const isBus = (v: unknown): v is Bus => BUSES.includes(v as Bus);
export type BeatName =
  | 'welcome'
  | 'word'
  | 'ask'
  | 'finale'
  | 'studio'
  | 'revise'
  | 'select'
  | 'dip'
  | 'correct'
  | 'retry'
  | 'reveal'
  | 'clear'
  | 'skip'
  | 'effort'
  | 'paint';
export type Beat = { name: BeatName; at: number };
