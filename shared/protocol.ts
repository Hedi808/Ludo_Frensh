import type { Command, Cue, Lesson } from './lesson';
import type { Edit, Paper } from './paper';
import type { TemplateId } from './templates';
export type Role = 'screen' | 'teacher';
export interface Ticket {
  code: string;
  token: string;
}
export interface Point {
  x: number;
  y: number;
}
// Times here are in the classroom's server-anchored clock, never the phone's wall clock.
export interface PointerPress extends Point {
  seq: number;
  at: number;
  connection: string;
}
export const PRESS_LIFETIME_MS = 1500;
export interface RoomView {
  motionReview: boolean;
  serverTime: number;
  code: string;
  origin: string;
  lesson: Lesson;
  screenOnline: boolean;
  teacherOnline: boolean;
  audioReady: boolean;
  speaking: boolean;
  pointer: Point;
}
export type Join = { role: Role; code?: string; token?: string };
export type Reply = { ok: true; ticket: Ticket; view: RoomView } | { ok: false; message: string };
export interface ClientEvents {
  'paper:read': (id: TemplateId, ack: (paper: Paper | null) => void) => void;
  'paper:edit': (
    msg: { id: TemplateId; rev: number; edit: Edit },
    ack: (revision: number | null) => void,
  ) => void;
  'room:join': (request: Join, ack: (reply: Reply) => void) => void;
  'room:leave': () => void;
  command: (command: Command, acknowledged?: (accepted: boolean) => void) => void;
  'pointer:move': (delta: Point) => void;
  'pointer:aim': (point: Point) => void;
  'pointer:select': (press: PointerPress, ack: (forwarded: boolean) => void) => void;
  'pointer:idle': () => void;
  'pointer:tap': () => void;
  'audio:ready': (ready: boolean) => void;
  'audio:speaking': (playing: boolean) => void;
}
export interface ServerEvents {
  view: (view: RoomView) => void;
  cue: (cue: Cue) => void;
  pointer: (point: Point, source?: 'motion') => void;
  tap: (point: Point, expiresAt?: number) => void;
  'pointer:idle': (resetTo?: Point) => void;
  replaced: () => void;
}
