import { MathUtils, type Object3D } from 'three';
import { COLORS, type Color, type Lesson, type Voice } from '../../shared/lesson';
import type { Beat } from '../../shared/studioMix';
import type { Target } from './input';
import { direct, smooth } from './direction';
import { buildBrushWork } from './brushWork';

/** One composer owns each pivot. Layer weights affect goals, not competing tweens. */
export function articulate(root: Object3D, shapes: Record<Color, Object3D>) {
  const find = (n: string) => {
    const o = root.getObjectByName(n);
    if (!o) throw Error(`Missing clay pivot: ${n}`);
    return o;
  };
  const joint = (n: string) => {
    const o = find(n);
    return { o, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone() };
  };
  const body = joint('Ludo'),
    head = joint('Head'),
    free = joint('FreeArm'),
    tail = joint('TailBase'),
    jaw = joint('Jaw'),
    mouth = joint('Mouth');
  const sides = ['L', 'R'].map((k) => ({
    eye: joint('Eye' + k),
    lid: joint('Lid' + k),
    brow: joint('Brow' + k),
    ear: joint('Ear' + k),
    foot: joint('Foot' + k),
  }));
  const work = buildBrushWork(root, shapes);
  let breath = 0,
    aperture = 0,
    reach = 0,
    contactError = 0;
  return {
    work,
    pose(
      s: Lesson,
      beat: Beat | null,
      say: Voice | null,
      envelope: number,
      now: number,
      dt: number,
      hover: Target,
      quiet: boolean,
      cup: Object3D,
    ) {
      const d = direct(s, beat, now, say, hover, quiet),
        g = d.gesture,
        face = d.expression;
      if (s.paused) {
        if (!say) {
          aperture = 0;
          jaw.o.position.y = jaw.p.y;
          jaw.o.rotation.x = jaw.r.x;
          mouth.o.position.y = mouth.p.y;
          mouth.o.scale.y = mouth.s.y * 0.52;
        }
        return { ...d, aperture, contactError };
      }
      const delta = Math.min(0.13, dt),
        k = quiet ? 1 : 1 - Math.exp(-12 * delta),
        ease = (v: number, n: number) => MathUtils.lerp(v, n, k);
      const expressive = !quiet && beat?.name !== 'skip';
      breath += delta;
      const strength = expressive ? 1 : 0;
      const sine = Math.sin,
        age = Number.isFinite(d.age) ? d.age : 3;
      const bounce = g === 'cheer' || g === 'bow' ? Math.sin(Math.PI * smooth(age / 1.35)) : 0;
      const nod =
        g === 'encourage'
          ? 0.12 * Math.sin(2 * Math.PI * smooth(age / 1.45))
          : g === 'bow'
            ? 0.22 * bounce
            : g === 'listen'
              ? 0.052
              : 0;
      const color = d.focus !== 'canvas' && d.focus !== 'audience' ? d.focus : null;
      const yaw = d.focus === 'canvas' ? -0.56 : color ? -0.24 * (COLORS.indexOf(color) - 1.5) : 0;
      const tilt =
        g === 'think'
          ? -0.135
          : g === 'listen' || g === 'invite'
            ? 0.1
            : g === 'wave'
              ? 0.063
              : g === 'sign'
                ? -0.09
                : 0;
      const demo = s.activity === 'paint';
      const stepDistance = 1.12,
        side = demo ? stepDistance : 0;
      body.o.position.x = ease(
        body.o.position.x,
        body.p.x + side + strength * 0.014 * sine(breath * 1.22),
      );
      body.o.position.y = ease(
        body.o.position.y,
        body.p.y + strength * (0.055 * bounce + 0.009 * sine(breath * 1.7)),
      );
      body.o.scale.y = body.s.y * (1 + strength * (0.004 * sine(breath * 2) + 0.017 * bounce));
      aperture = quiet
        ? say
          ? 0.18
          : 0
        : MathUtils.lerp(
            aperture,
            envelope,
            1 - Math.exp(-(envelope > aperture ? 35 : 22) * delta),
          );
      head.o.rotation.set(
        ease(
          head.o.rotation.x,
          head.r.x + strength * (nod + (color ? 0.13 : 0) + 0.025 * aperture),
        ),
        ease(head.o.rotation.y, head.r.y + yaw * (quiet ? 0.28 : 1)),
        ease(head.o.rotation.z, head.r.z + strength * (tilt + 0.012 * sine(breath * 0.85))),
      );
      jaw.o.rotation.x = ease(jaw.o.rotation.x, jaw.r.x + 0.24 * aperture);
      jaw.o.position.y = jaw.p.y - 0.115 * aperture;
      const smile = face === 'happy' || face === 'encouraging' || face === 'celebrating';
      mouth.o.scale.set(
        mouth.s.x * (1 + (smile ? 0.16 : 0) - 0.14 * aperture),
        mouth.s.y * (0.52 + 1.0 * aperture + (smile ? 0.09 : 0)),
        mouth.s.z,
      );
      mouth.o.position.y = mouth.p.y - 0.064 * aperture;
      const blink = expressive ? Math.max(0, 1 - Math.abs((breath % 4.67) - 2.38) / 0.115) : 0;
      const slide = MathUtils.clamp((body.o.position.x - body.p.x) / stepDistance, 0, 1);
      sides.forEach(({ eye, lid, brow, ear, foot }, i) => {
        const sign = i ? 1 : -1;
        const stride = smooth((slide - i * 0.45) / 0.55);
        foot.o.position.x = foot.p.x - (stride - slide) * stepDistance * 0.91 * strength;
        foot.o.position.y = foot.p.y + 0.105 * sine(stride * Math.PI) * strength;
        eye.o.position.x = ease(eye.o.position.x, eye.p.x + 0.075 * yaw);
        eye.o.position.y = ease(eye.o.position.y, eye.p.y - (color ? 0.027 : 0));
        eye.o.scale.y = eye.s.y * (1 - 0.97 * blink) * (smile ? 0.9 : 1);
        lid.o.visible = blink > 0.64;
        const lift =
          face === 'curious'
            ? i
              ? 0.08
              : 0.022
            : face === 'surprised'
              ? 0.09
              : face === 'thinking'
                ? i
                  ? 0.055
                  : -0.025
                : smile
                  ? 0.035
                  : 0;
        brow.o.position.y = ease(brow.o.position.y, brow.p.y + lift * (quiet ? 0.4 : 1));
        brow.o.rotation.z = ease(
          brow.o.rotation.z,
          brow.r.z + sign * (smile ? 0.1 : face === 'thinking' ? 0.15 : 0),
        );
        ear.o.rotation.z = ease(
          ear.o.rotation.z,
          ear.r.z +
            sign *
              strength *
              ((g === 'listen' ? 0.1 : 0) + 0.11 * bounce + 0.034 * sine(breath * 1.2 + i)),
        );
      });
      tail.o.rotation.z = ease(
        tail.o.rotation.z,
        tail.r.z + strength * (0.059 * sine(breath * 1.65) + 0.16 * bounce),
      );
      free.o.rotation.z = ease(
        free.o.rotation.z,
        free.r.z - strength * (g === 'invite' ? 0.27 : g === 'think' ? 0.19 : 0.34 * bounce),
      );
      free.o.rotation.x = ease(
        free.o.rotation.x,
        free.r.x - strength * (g === 'invite' || g === 'listen' ? 0.16 : 0),
      );
      const wave = g === 'wave' ? smooth(age / 0.27) * (1 - smooth((age - 1.55) / 0.5)) : 0;
      const armZ =
        strength *
        (wave * (0.19 + 0.2 * sine(age * 9)) + (g === 'point' ? 0.36 : 0) + 0.22 * bounce);
      const wants =
        demo && s.stroke && expressive && beat?.name !== 'skip'
          ? d.p < 1
            ? smooth(d.p / 0.1)
            : g === 'sign'
              ? 1 - smooth((age - 1.95) / 0.6)
              : 0
          : 0;
      reach = wants < reach ? ease(reach, wants) : wants;
      // With weights at one, aim exactly at the sampled surface. At the start/end
      // of an interrupted take, blend the physical joints back to their rest pose.
      const alpha = reach > 0.995 ? 1 : k;
      contactError = work.pose(
        s.step >= 1 && s.step <= 4 ? COLORS[s.step - 1] : 'rouge',
        d.p,
        cup,
        reach,
        armZ,
        strength * (g === 'point' ? 0.08 : 0),
        strength * (wave * 0.22 * sine(age * 9 - 0.5) + 0.08 * bounce),
        alpha,
        g === 'point' && !quiet ? color : null,
      );
      return { ...d, aperture, contactError };
    },
  };
}
