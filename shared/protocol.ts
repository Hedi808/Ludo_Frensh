import type { Command, Cue, Lesson } from './lesson';
export type Role = 'screen' | 'teacher';
export interface Ticket {
  code: string;
  token: string;
}
export interface Point {
  x: number;
  y: number;
}
export interface RoomView {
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
  'room:join': (request: Join, ack: (reply: Reply) => void) => void;
  'room:leave': () => void;
  command: (command: Command) => void;
  'pointer:move': (delta: Point) => void;
  'pointer:tap': () => void;
  'audio:ready': (ready: boolean) => void;
  'audio:speaking': (playing: boolean) => void;
}
export interface ServerEvents {
  view: (view: RoomView) => void;
  cue: (cue: Cue) => void;
  pointer: (point: Point) => void;
  tap: (point: Point) => void;
  replaced: () => void;
}
