import type { Lesson, Voice } from '../../shared/lesson';
import { colorOf, isGame, paintFraction, COLORS } from '../../shared/lesson';
import { MathUtils, type Object3D } from 'three';
import type { Target } from './input';
export type Mood =
  'idle' | 'wave' | 'look' | 'point' | 'listen' | 'think' | 'paint' | 'cheer' | 'encourage';
export function mood(
  s: Lesson,
  voice: Voice | null,
  party: number,
  p: number,
  age: number,
  focus: Target,
): Mood {
  if (s.paused) return 'idle';
  if (party || (s.outcome === 'correct' && age < 2.0)) return 'cheer';
  if (s.activity === 'paint' && s.stroke && p < 1) return 'paint';
  if (s.outcome === 'retry' && age < 2.6) return 'encourage';
  if (voice) return 'listen';
  if (focus && focus !== 'canvas') return 'look';
  if (s.activity === 'paint') return 'point';
  if (s.step === 0 && age < 2.2) return 'wave';
  if (isGame(s.step) && s.activity === 'guide' && age < 3) return 'think';
  if (colorOf(s.step) && age < 2.7) return 'point';
  return 'idle';
}
export function articulate(root: Object3D) {
  const actor = root.getObjectByName('Ludo')!,
    head = root.getObjectByName('Head')!,
    arm = root.getObjectByName('BrushArm')!,
    other = root.getObjectByName('FreeArm')!;
  const eyes = ['EyeL', 'EyeR'].map((k) => root.getObjectByName(k)!);
  const h = head.rotation.clone(),
    a = arm.rotation.clone(),
    o = other.rotation.clone(),
    base = actor.scale.clone(),
    y = actor.position.y;
  return (
    s: Lesson,
    voice: Voice | null,
    party: number,
    now: number,
    t: number,
    age: number,
    delta: number,
    focus: Target,
    reduced: boolean,
  ) => {
    const p = paintFraction(s.stroke, now),
      state = mood(s, voice, party, p, age, focus);
    if (s.paused) return state; // Hold the pose as well as the painted region.
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(delta, 0.16) * 9),
      wave = Math.sin(age * 11) * Math.max(0, 1 - age / 2.2);
    const color = focus && focus !== 'canvas' ? focus : s.pigment || colorOf(s.step);
    const look = color ? (COLORS.indexOf(color) - 1.5) * 0.13 : 0;
    const turn =
      state === 'paint'
        ? 0.46
        : state === 'point'
          ? 0.23
          : state === 'look'
            ? look
            : state === 'listen'
              ? -0.08
              : 0;
    const nod =
      state === 'think'
        ? -0.095
        : state === 'listen'
          ? 0.077
          : state === 'encourage'
            ? Math.sin(age * 5) * 0.075
            : state === 'look'
              ? 0.14
              : 0;
    const apply = (v: number, g: number) => MathUtils.lerp(v, g, k);
    const lift =
      state === 'wave'
        ? 0.12 + wave * 0.17
        : state === 'paint'
          ? 0.46 + Math.sin(p * Math.PI * 6) * 0.12
          : state === 'point'
            ? 0.22
            : state === 'cheer'
              ? -0.18
              : 0;
    head.rotation.y = apply(head.rotation.y, h.y - (reduced ? 0 : turn));
    head.rotation.x = apply(
      head.rotation.x,
      h.x + (reduced ? 0 : nod + 0.013 * Math.sin(t * 1.42)),
    );
    head.rotation.z = apply(
      head.rotation.z,
      h.z +
        (reduced
          ? 0
          : state === 'listen'
            ? 0.1
            : state === 'think'
              ? -0.085
              : 0.014 * Math.sin(t * 0.86)),
    );
    arm.rotation.z = apply(arm.rotation.z, a.z + (reduced ? 0 : lift));
    arm.rotation.x = apply(
      arm.rotation.x,
      a.x + (reduced ? 0 : state === 'paint' ? 0.13 * Math.sin(p * Math.PI * 4) : 0),
    );
    other.rotation.z = apply(other.rotation.z, o.z + (reduced ? 0 : state === 'cheer' ? -0.23 : 0));
    actor.scale.y = base.y * (reduced ? 1 : 1 + 0.005 * Math.sin(t * 2.1));
    actor.position.y =
      y +
      (reduced
        ? 0
        : state === 'cheer'
          ? Math.abs(Math.sin(age * 5.5)) * 0.065 * Math.max(0, 1 - age / 2)
          : 0);
    const blink = reduced
      ? 1
      : 1 - 0.93 * Math.max(0, 1 - Math.abs(((t + 0.91) % 4.84) - 0.115) / 0.115);
    for (const e of eyes) e.scale.y = blink;
    return state;
  };
}
