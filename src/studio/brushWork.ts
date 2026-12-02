import { Box3, Euler, MathUtils, Object3D, Quaternion, Raycaster, Vector3 } from 'three';
import { COLORS, PAINT_MARK_IN, PAINT_MARK_OUT, type Color } from '../../shared/lesson';
import { painted, smooth } from './direction';

// Resolve a path on each *actual* sculpted relief once, including the raised
// sky/cloud and leaf details. No per-frame triangle searches or stretching.
const STEPS = 48;
export function buildBrushWork(root: Object3D, shapes: Record<Color, Object3D>) {
  root.updateMatrixWorld(true);
  const actor = root.getObjectByName('Ludo')!,
    arm = root.getObjectByName('BrushArm')!,
    wrist = root.getObjectByName('BrushWrist')!,
    tip = root.getObjectByName('BrushPigment')!;
  const tipLocal = new Vector3(-0.095, 0.446, 0); // Exact authored bristle point relative to BrushPigment.
  const a0 = arm.quaternion.clone(),
    w0 = wrist.quaternion.clone(),
    upper = wrist.position.clone(),
    bristle = wrist.worldToLocal(tip.localToWorld(tipLocal.clone()));
  const l1 = upper.length(),
    l2 = bristle.length();
  upper.normalize().applyQuaternion(a0);
  bristle.normalize().applyQuaternion(w0);
  const path = {} as Record<Color, { rows: Vector3[]; bottom: number; top: number }>;
  const ray = new Raycaster();
  ray.ray.direction.set(0, 0, -1);
  function sheet(c: Color) {
    if (path[c]) return path[c];
    const shape = shapes[c],
      box = new Box3().setFromObject(shape, true),
      rows = [];
    const h = box.max.y - box.min.y,
      w = box.max.x - box.min.x,
      mid = (box.max.x + box.min.x) / 2;
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS,
        y = box.min.y + h * (0.004 + 0.992 * u),
        preferred =
          mid +
          w *
            (0.21 * Math.sin(u * 4 * Math.PI) * Math.sin(Math.PI * u) +
              (c === 'vert' ? 0.28 * (u - 0.5) : 0));
      let point: Vector3 | undefined;
      for (const shift of [0, -0.08, 0.08, -0.18, 0.18, -0.32, 0.32]) {
        ray.ray.origin.set(preferred + w * shift, y, 9);
        const hit = ray.intersectObject(shape, true)[0];
        if (hit) {
          point = hit.point.clone();
          point.z += 0.013;
          break;
        }
      }
      rows.push(point || new Vector3(preferred, y, (box.max.z + box.min.z) / 2));
    }
    return (path[c] = { rows, bottom: box.min.y - 0.018, top: box.max.y + 0.018 });
  }
  const n = new Vector3(),
    pole = new Vector3(),
    elbow = new Vector3(),
    end = new Vector3(),
    local = new Vector3(),
    inv = new Quaternion(),
    aq = new Quaternion(),
    wq = new Quaternion(),
    rot = new Euler();
  const target = new Vector3(),
    actual = new Vector3(),
    dip = new Vector3(),
    inkPoint = new Vector3(),
    easeBridge = new Vector3();
  const pots = Object.fromEntries(
    COLORS.map((c) => [c, root.getObjectByName('Pot_' + c)!]),
  ) as Record<Color, Object3D>;
  return {
    target,
    actual,
    tipLocal,
    frontier(c: Color, p: number) {
      const r = sheet(c);
      return MathUtils.lerp(r.bottom, r.top, painted(p));
    },
    pose(
      c: Color,
      p: number,
      cup: Object3D,
      weight: number,
      armZ: number,
      armX: number,
      wristZ: number,
      alpha: number,
      point: Color | null,
    ) {
      if (point && weight < 0.001) {
        aq.setFromUnitVectors(upper, end.set(-0.64, -0.12, 0.72).normalize()).multiply(a0);
        arm.quaternion.slerp(aq, alpha);
        local.set(0, 1.2, 0);
        pots[point].localToWorld(local);
        arm.worldToLocal(local);
        local.sub(wrist.position).normalize();
        wq.setFromUnitVectors(bristle, local).multiply(w0);
        wrist.quaternion.slerp(wq, alpha);
        return 0;
      }
      if (weight < 0.0005) {
        arm.quaternion.slerp(inv.setFromEuler(rot.set(armX, 0, armZ)).premultiply(a0), alpha);
        wrist.quaternion.slerp(inv.setFromEuler(rot.set(0, 0, wristZ)).premultiply(w0), alpha);
        return 0;
      }
      const { rows } = sheet(c),
        v = painted(p) * STEPS,
        j = Math.min(STEPS - 1, Math.floor(v));
      inkPoint.lerpVectors(rows[j], rows[j + 1], v - j);
      dip.set(0, 1.22, 0);
      cup.localToWorld(dip);
      const travel = smooth((p - 0.12) / (PAINT_MARK_IN - 0.12));
      target.lerpVectors(dip, inkPoint, travel);
      target.y += 0.38 * Math.sin(travel * Math.PI) + 0.14 * (1 - smooth(p / 0.1));
      target.z += 0.12 * Math.sin(travel * Math.PI);
      // Once the mark is complete, lift the bristles away without dragging ink back.
      const lift = smooth((p - PAINT_MARK_OUT) / (1 - PAINT_MARK_OUT));
      target.y += 0.1 * lift;
      target.z += 0.2 * lift;
      local.copy(target);
      actor.worldToLocal(local);
      n.copy(local).sub(arm.position);
      const length = MathUtils.clamp(n.length(), Math.abs(l2 - l1) + 0.0001, l1 + l2 - 0.0001);
      n.normalize();
      const along = (l1 * l1 - l2 * l2 + length * length) / (2 * length);
      pole.set(-0.68, -0.6, 0.8);
      pole.addScaledVector(n, -pole.dot(n)).normalize();
      elbow
        .copy(n)
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
      aq.setFromUnitVectors(upper, end.copy(elbow).normalize()).multiply(a0);
      end
        .copy(n)
        .multiplyScalar(length)
        .sub(elbow)
        .normalize()
        .applyQuaternion(inv.copy(aq).invert());
      wq.setFromUnitVectors(bristle, end).multiply(w0);
      const restA = inv
        .setFromEuler(rot.set(armX, 0, armZ))
        .premultiply(a0)
        .slerp(aq, weight);
      arm.quaternion.slerp(restA, alpha);
      const restW = inv
        .setFromEuler(rot.set(0, 0, wristZ))
        .premultiply(w0)
        .slerp(wq, weight);
      wrist.quaternion.slerp(restW, alpha);
      tip.localToWorld(actual.copy(tipLocal));
      return easeBridge.copy(actual).sub(target).length();
    },
  };
}
