import { randomBytes, randomInt } from 'node:crypto';
import { initialLesson } from '../shared/lesson.ts';
import type { Lesson } from '../shared/lesson.ts';
import type { Point, RoomView, Role } from '../shared/protocol.ts';
import type { Paper } from '../shared/paper.ts';
import type { TemplateId } from '../shared/templates.ts';

export interface Room {
  papers: Partial<Record<TemplateId, Paper>>;
  motionReview: boolean;
  code: string;
  origin: string;
  lesson: Lesson;
  pointer: Point;
  audioReady: boolean;
  speaking: boolean;
  screenToken: string;
  teacherToken: string | null;
  screen: string | null;
  teacher: string | null;
  idleSince: number;
}
const secret = () => randomBytes(24).toString('base64url');
export const IDLE_TTL = 90 * 60 * 1000;
export function createRoom(rooms: Map<string, Room>, origin: string, motionReview = false): Room {
  let code: string;
  do {
    code = String(randomInt(100000, 1000000));
  } while (rooms.has(code));
  const room = {
    papers: {},
    motionReview,
    code,
    origin,
    lesson: initialLesson(),
    pointer: { x: 0.5, y: 0.5 },
    audioReady: false,
    speaking: false,
    screenToken: secret(),
    teacherToken: null,
    screen: null,
    teacher: null,
    idleSince: Date.now(),
  };
  rooms.set(code, room);
  return room;
}
export const newTeacherToken = secret;
export function viewOf(room: Room): RoomView {
  return {
    motionReview: room.motionReview,
    serverTime: Date.now(),
    code: room.code,
    origin: room.origin,
    lesson: room.lesson,
    pointer: room.pointer,
    audioReady: room.audioReady,
    speaking: room.speaking,
    screenOnline: Boolean(room.screen),
    teacherOnline: Boolean(room.teacher),
  };
}
export function detach(room: Room, role: Role, id: string) {
  if (room[role] !== id) return;
  room[role] = null;
  room.pointer = { x: 0.5, y: 0.5 };
  room.idleSince = Date.now();
  if (role === 'screen') {
    room.audioReady = false;
    room.speaking = false;
  }
  if (role === 'teacher') room.lesson = { ...room.lesson, spotlight: false };
}
export function sweepRooms(rooms: Map<string, Room>, now = Date.now()) {
  for (const [code, room] of rooms)
    if (!room.screen && !room.teacher && now - room.idleSince > IDLE_TTL) rooms.delete(code);
}
