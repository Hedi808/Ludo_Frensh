import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, Suspense } from 'react';
import {
  BoxGeometry,
  SphereGeometry,
  CubeUVReflectionMapping,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  Raycaster,
  Vector2,
  Vector3,
  Plane,
  MathUtils,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {
  COLORS,
  colorOf,
  paintFraction,
  PAINT_MARK_IN,
  PAINT_MARK_OUT,
  type Color,
  type Command,
  type Lesson,
  type Voice,
} from '../../shared/lesson';
import { studioTime } from '../lib/studioClock';
import { articulate } from './actor';
import { bindStudio, type Target } from './input';
import type { Quality } from './settings';
import type { Beat } from '../../shared/studioMix';
import { sound } from '../lib/sound';
import { contactMatte } from './contactMatte';

export interface LiveProps {
  lesson: Lesson;
  say: Voice | null;
  party: number;
  beat: Beat | null;
  quality: Exclude<Quality, 'illustrated'>;
  reduced: boolean;
  ready: boolean;
  send: (c: Command) => void;
  onReady: () => void;
  onFailure: (s: string) => void;
}
const extendLoader = (l: GLTFLoader) => l.setMeshoptDecoder(MeshoptDecoder);
const tint: Record<Color, string> = {
  rouge: '#e94c40',
  bleu: '#387ed7',
  jaune: '#ffd044',
  vert: '#53a96e',
};
const URL = '/studio/atelier.glb';
const limits = {
  high: { dpr: 1.8, hz: 60 },
  balanced: { dpr: 1.35, hz: 40 },
  low: { dpr: 0.85, hz: 22 },
};
function rendererInfo(gl: WebGLRenderer) {
  const ctx = gl.getContext();
  const ext = ctx.getExtension('WEBGL_debug_renderer_info');
  return ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : 'WebGL 2';
}

function Cast(props: LiveProps) {
  const { gl, camera, scene, invalidate, setDpr } = useThree();
  const canvas = gl.domElement;
  const model = useLoader(GLTFLoader, URL, extendLoader);
  const probe = useLoader(HDRLoader, '/studio/softboxes.hdr');
  const rig = useMemo(() => {
    const root = model.scene.clone(true),
      common = new MeshStandardMaterial({ vertexColors: true, roughness: 0.61 });
    common.side = 2;
    const shapes: Partial<Record<Color, Object3D>> = {},
      shapeMats: Partial<Record<Color, MeshStandardMaterial>> = {};
    root.traverse((o) => {
      if (o instanceof Mesh) {
        o.material = common;
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const clip = new Plane(new Vector3(0, -1, 0), 12);
    const inks: Partial<Record<Color, { value: number }>> = {};
    for (const c of COLORS) {
      const shape = root.getObjectByName(`Shape_${c}`)!;
      shapes[c] = shape;
      const m = common.clone();
      const ink = { value: 0 };
      inks[c] = ink;
      m.onBeforeCompile = (shader) => {
        shader.uniforms.repaint = ink;
        shader.fragmentShader =
          'uniform float repaint;\n' +
          shader.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n if(repaint>0.5){ diffuseColor.rgb=diffuse*clamp(0.73+0.30*max(vColor.r,max(vColor.g,vColor.b)),0.7,1.05); }',
          );
      };
      shapeMats[c] = m;
      shape.traverse((o) => {
        if (o instanceof Mesh) o.material = m;
      });
    }
    const brushMat = new MeshStandardMaterial({ color: tint.rouge, roughness: 0.33 });
    root.getObjectByName('BrushPigment')?.traverse((o) => {
      if (o instanceof Mesh) o.material = brushMat;
    });
    const paper = new MeshStandardMaterial({ color: '#e4d3b2', roughness: 0.89 });
    const ghosts = COLORS.map((c) => {
      const src = shapes[c]!,
        ghost = src.clone(true);
      ghost.name = `Paper_${c}`;
      ghost.position.z -= 0.022;
      ghost.visible = false;
      ghost.traverse((o) => {
        if (o instanceof Mesh) {
          o.material = paper;
          o.castShadow = false;
        }
      });
      src.parent!.add(ghost);
      return ghost;
    });
    const dab = new Mesh(new SphereGeometry(0.043, 12, 8), brushMat);
    root.add(dab);
    dab.visible = false;
    const pots = COLORS.map((c) => root.getObjectByName(`Pot_${c}`)!);
    const homes = pots.map((p) => p.position.y);
    const glaze = common.clone();
    glaze.roughness = 0.3;
    for (const item of [...pots, root.getObjectByName('EyeL')!, root.getObjectByName('EyeR')!])
      item.traverse((o) => {
        if (o instanceof Mesh) o.material = glaze;
      });
    // An easel-side sample cup uses the same pot sculpt and glaze. The four
    // bench pots and their hit proxies never leave the children's answer row.
    const easel = root.getObjectByName('WelcomePainting')!.parent!;
    const cups = pots.map((p) => {
      const cup = p.clone(true);
      cup.name = 'Easel sample';
      cup.scale.setScalar(0.29);
      cup.position.set(-0.12, 1.409, 0.21);
      cup.visible = false;
      easel.add(cup);
      return cup;
    });
    const actor = articulate(root, shapes as Record<Color, Object3D>);
    const matte = contactMatte();
    root.add(matte.mesh);
    const fox = root.getObjectByName('Ludo')!;
    const invisible = new MeshBasicMaterial({ visible: false });
    const targets: Mesh[] = [];
    pots.forEach((pot, i) => {
      const hit = new Mesh(new BoxGeometry(1.7, 1.39, 1.66), invisible);
      hit.position.y = 0.65;
      hit.userData.target = COLORS[i];
      pot.add(hit);
      targets.push(hit);
    });
    const patch = new Mesh(new BoxGeometry(2.28, 2.45, 0.15), invisible);
    patch.position.set(4.18, 3.12, 0.01);
    patch.rotation.y = -0.14;
    patch.userData.target = 'canvas';
    root.add(patch);
    targets.push(patch);
    return {
      root,
      common,
      shapes,
      shapeMats,
      inks,
      brushMat,
      paper,
      ghosts,
      dab,
      tip: root.getObjectByName('BrushPigment')!,
      clip,
      pots,
      homes,
      targets,
      invisible,
      actor,
      cups,
      matte,
      fox,
      welcome: root.getObjectByName('WelcomePainting')!,
      dispose() {
        matte.dispose();
        common.dispose();
        glaze.dispose();
        brushMat.dispose();
        paper.dispose();
        dab.geometry.dispose();
        invisible.dispose();
        for (const m of Object.values(shapeMats)) m.dispose();
        for (const m of targets) m.geometry.dispose();
      },
    };
  }, [model]);
  const latest = useRef(props);
  latest.current = props;
  const hover = useRef<Target>(null),
    marked = useRef(false);
  const ray = useMemo(() => new Raycaster(), []),
    uv = useMemo(() => new Vector2(), []);
  const samples = useRef({
    profile: new URLSearchParams(location.search).has('motionProfile'),
    poseMs: 0,
    times: [] as number[],
    prev: 0,
    downshift: false,
    frames: 0,
    lastReported: 0,
  });
  useEffect(() => () => rig.dispose(), [rig]);
  useLayoutEffect(() => {
    probe.mapping = CubeUVReflectionMapping;
    scene.environment = probe;
    scene.environmentIntensity = 0.44;
    return () => {
      scene.environment = null;
    };
  }, [scene, probe]);
  useLayoutEffect(() => {
    invalidate();
  }, [
    props.lesson.step,
    props.lesson.activity,
    props.lesson.outcome,
    props.lesson.stroke?.take,
    props.party,
    invalidate,
  ]);
  useLayoutEffect(() => {
    invalidate();
  }, [props, invalidate]);
  useEffect(() => {
    gl.localClippingEnabled = true;
    const hit = (x: number, y: number, select: boolean): Target => {
      if (document.querySelector('dialog[open]') || !latest.current.ready) return null;
      const r = canvas.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) {
        hover.current = null;
        return null;
      }
      uv.set(((x - r.left) / r.width) * 2 - 1, (-(y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(uv, camera);
      const target = (ray.intersectObjects(rig.targets, false)[0]?.object.userData.target ??
        null) as Target;
      const actual =
        target === 'canvas' && latest.current.lesson.activity !== 'paint' ? null : target;
      if (hover.current !== actual) {
        hover.current = actual;
        canvas.style.cursor = actual ? 'pointer' : '';
        canvas.dataset.hover = actual ?? '';
        invalidate();
      }
      if (select && actual) {
        if (actual === 'canvas') latest.current.send({ type: 'applyPaint' });
        else latest.current.send({ type: 'swatch', color: actual });
      }
      return actual;
    };
    const off = bindStudio({
      hit,
      focus: (target) => {
        if (hover.current === target) return;
        hover.current = target;
        canvas.dataset.hover = target ?? '';
        invalidate();
      },
    });
    const move = (e: PointerEvent) => hit(e.clientX, e.clientY, false);
    const leave = () => {
      hover.current = null;
      canvas.dataset.hover = '';
      invalidate();
    };
    const click = (e: MouseEvent) => hit(e.clientX, e.clientY, true);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('click', click);
    return () => {
      off();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('click', click);
    };
  }, [rig, ray, camera, canvas, gl, invalidate, uv]);
  useEffect(() => {
    // On demand: no continuous renderer while paused, static or backgrounded.
    samples.current.prev = 0;
    samples.current.times.length = 0;
    const id =
      !props.lesson.paused && !props.reduced
        ? setInterval(() => {
            if (!document.hidden) invalidate();
          }, 1000 / limits[props.quality].hz)
        : undefined;
    const visible = () => {
      samples.current.prev = 0;
      if (!document.hidden) invalidate();
    };
    document.addEventListener('visibilitychange', visible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [props.reduced, props.lesson.paused, props.lesson.stroke, props.quality, invalidate]);
  useFrame((_, dt) => {
    const s = latest.current.lesson,
      now = performance.now(),
      clock = studioTime();
    const p = paintFraction(s.stroke, clock),
      demo = s.activity === 'paint',
      word = s.step >= 1 && s.step <= 4 ? colorOf(s.step) : null;
    const inkColor = demo && s.stroke && p < 1 ? s.stroke.color : s.pigment || word || 'rouge';
    rig.brushMat.color.set(
      s.step >= 5 && s.step <= 8 && s.activity === 'guide'
        ? s.choice && (s.outcome === 'correct' || s.outcome === 'revealed')
          ? tint[s.choice]
          : '#bb8451'
        : tint[inkColor],
    );
    rig.welcome.visible = !demo && (!word || s.activity === 'review');
    for (const c of COLORS) {
      const shape = rig.shapes[c]!,
        m = rig.shapeMats[c]!;
      shape.visible = !!word && word === c && s.activity !== 'review' && (!demo || !!s.stroke);
      const arrival =
        latest.current.beat?.name === 'word' && !demo && !latest.current.reduced
          ? MathUtils.clamp((clock - latest.current.beat.at) / 320, 0, 1)
          : 1;
      if (!s.paused) shape.scale.setScalar(1 - 0.065 * (1 - arrival) ** 2);
      if (demo && s.stroke) {
        rig.inks[c]!.value = 1;
        m.color.set(tint[s.stroke.color]);
        if (word) rig.clip.constant = rig.actor.work.frontier(word, latest.current.reduced ? 1 : p);
        m.roughness = latest.current.reduced
          ? 0.61
          : 0.35 + 0.26 * Math.min(1, Math.max(0, (p - 0.88) / 0.12));
        if (!m.clippingPlanes) {
          m.clippingPlanes = [rig.clip];
          m.needsUpdate = true;
        }
      } else {
        rig.inks[c]!.value = 0;
        m.color.set(0xffffff);
        m.roughness = 0.61;
        if (m.clippingPlanes) {
          m.clippingPlanes = null;
          m.needsUpdate = true;
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      const c = COLORS[i],
        chosen = (s.choice || s.pigment || word) === c,
        focused = hover.current === c;
      rig.ghosts[i].visible = demo && word === c && (!s.stroke || p < 1);
      const pot = rig.pots[i];
      rig.cups[i].visible = demo && !!s.pigment && inkColor === c;
      const target = rig.homes[i] + (focused ? 0.17 : chosen ? 0.085 : 0);
      pot.position.y = MathUtils.lerp(
        pot.position.y,
        target,
        latest.current.reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.15) * 15),
      );
    }
    const profile = samples.current.profile,
      poseStart = profile ? performance.now() : 0;
    const state = rig.actor.pose(
      s,
      latest.current.beat,
      latest.current.say,
      sound.envelope(),
      clock,
      dt,
      hover.current,
      latest.current.reduced,
      rig.cups[COLORS.indexOf(inkColor)],
    );
    if (profile) samples.current.poseMs += performance.now() - poseStart;
    rig.matte.mesh.position.set(rig.fox.position.x, 0.014, rig.fox.position.z + 0.12);
    if (canvas.dataset.mood !== state.gesture) canvas.dataset.mood = state.gesture;
    if (canvas.dataset.expression !== state.expression)
      canvas.dataset.expression = state.expression;
    if (canvas.dataset.focus !== state.focus) canvas.dataset.focus = state.focus;
    const jaw = String(Math.round(state.aperture * 100));
    if (canvas.dataset.jaw !== jaw) canvas.dataset.jaw = jaw;
    const ex = word ?? 'landscape',
      ink = s.stroke?.color ?? '';
    if (canvas.dataset.example !== ex) canvas.dataset.example = ex;
    if (canvas.dataset.ink !== ink) canvas.dataset.ink = ink;
    rig.dab.visible =
      demo &&
      !!s.stroke &&
      p >= PAINT_MARK_IN &&
      p <= PAINT_MARK_OUT &&
      !latest.current.reduced &&
      state.gesture === 'paint';
    if (rig.dab.visible) {
      rig.dab.position.copy(rig.actor.work.actual);
      rig.dab.scale.set(1, 0.76, 0.42);
    }
    const contact = rig.dab.visible ? state.contactError.toFixed(3) : '';
    if (canvas.dataset.contact !== contact) canvas.dataset.contact = contact;
    const info = samples.current;
    if (info.prev && !s.paused && !props.reduced) {
      info.times.push(now - info.prev);
      if (info.times.length > 120) info.times.shift();
    }
    info.prev = now;
    info.frames++;
    if (now - info.lastReported > 700) {
      info.lastReported = now;
      const avg = info.times.reduce((a, b) => a + b, 0) / (info.times.length || 1);
      canvas.dataset.stats = JSON.stringify({
        poseMs: profile ? info.poseMs : undefined,
        at: now,
        frames: info.frames,
        hz: avg ? +(1000 / avg).toFixed(1) : null,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        dpr: gl.getPixelRatio(),
        renderer: canvas.dataset.gpu,
      });
      if (!info.downshift && info.times.length >= 45 && avg > 65 && gl.getPixelRatio() > 0.8) {
        info.downshift = true;
        setDpr(Math.max(0.7, gl.getPixelRatio() * 0.74));
      }
    }
    const pct = String(Math.round(p * 100));
    if (canvas.dataset.paint !== pct) canvas.dataset.paint = pct;
    if (!marked.current) {
      marked.current = true;
      canvas.dataset.studio = 'live';
      canvas.dataset.gpu = rendererInfo(gl);
      performance.mark('lf-studio-live');
      props.onReady();
    }
  });
  return (
    <>
      <hemisphereLight args={['#fff4df', '#d3a783', 0.94]} />
      <directionalLight
        position={[-5, 9, 6]}
        color="#fff1dc"
        intensity={2.42}
        castShadow={props.quality !== 'low'}
        shadow-mapSize-width={props.quality === 'high' ? 2048 : 1024}
        shadow-mapSize-height={props.quality === 'high' ? 2048 : 1024}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-6}
        shadow-normalBias={0.028}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[5, 4, -2]} color="#fff1c9" intensity={0.96} />
      <primitive object={rig.root} dispose={null} />
    </>
  );
}
export default function LiveStudio(props: LiveProps) {
  const [camera] = useState(() => {
    const c = new OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 80);
    c.position.set(0, 8.45, 18);
    c.lookAt(0, 2.65, 0);
    Object.assign(c, { manual: true });
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    return c;
  });
  return (
    <Canvas
      camera={camera}
      shadows={props.quality === 'low' ? false : { type: PCFShadowMap }}
      frameloop="demand"
      dpr={Math.min(window.devicePixelRatio, limits[props.quality].dpr)}
      gl={{ alpha: true, antialias: props.quality !== 'low', powerPreference: 'low-power' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <Suspense fallback={null}>
        <Cast {...props} />
      </Suspense>
    </Canvas>
  );
}
