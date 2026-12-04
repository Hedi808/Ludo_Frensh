import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { colorOf, paintFraction, type Color, type Lesson, type Voice } from '../../shared/lesson';
import { studioTime } from '../lib/studioClock';
import { paintBox } from '../../shared/pigments';
import type { Graphics } from './settings';
import type { Beat } from '../../shared/studioMix';
import { painted } from './direction';
const Live = lazy(() => import('./LiveStudio'));
class RenderBoundary extends Component<
  { children: ReactNode; fail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
let capable = false;
function supports3D() {
  if (capable) return true;
  try {
    const ctx = document.createElement('canvas').getContext('webgl2');
    capable = !!ctx;
    ctx?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    capable = false;
  }
  return capable;
}
const SHAPE_PATHS: Record<Color, string> = {
  rouge:
    'M51 29C23 8 7 37 20 64Q28 88 49 78Q71 91 81 63C94 31 69 17 51 29Z M49 28Q47 15 60 8L64 12Q53 19 53 29Z',
  bleu: 'M10 22Q10 17 16 17H84Q90 17 90 23V76Q90 82 84 82H16Q10 82 10 76Z',
  jaune:
    'M50 22a28 28 0 1 0 .01 0 M47 4h6v12h-6z M47 85h6v12h-6z M4 47h12v6H4z M85 47h12v6H85z M15 18l4-4 10 10-4 4z M72 75l4-4 10 10-4 4z M73 24l10-10 4 4-10 10z M14 81l10-10 4 4-10 10z',
  vert: 'M31 87Q4 40 69 9Q89 67 38 84L29 96 25 93Z',
};
function IllustratedPaint({ s, reduced }: { s: Lesson; reduced: boolean }) {
  const rect = useRef<SVGRectElement>(null);
  const word = colorOf(s.step) || 'jaune';
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const p = reduced && s.stroke ? 1 : paintFraction(s.stroke, studioTime());
      rect.current?.setAttribute('y', String((1 - painted(p)) * 100));
      if (p < 1 && s.stroke && !s.paused) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [s.stroke, s.paused, reduced]);
  return (
    <svg
      className={`paper-paint color-${s.stroke?.color || word}`}
      viewBox="0 0 100 100"
      aria-label={`Toile : ${s.stroke ? paintBox[s.stroke.color].word : 'à peindre'}`}
    >
      <defs>
        <clipPath id="paint-region">
          <rect ref={rect} width="100" y="100" height="100" />
        </clipPath>
      </defs>
      <path
        d={SHAPE_PATHS[word]}
        fill="none"
        stroke="#b79873"
        strokeWidth="1.1"
        strokeDasharray="2.4 1.8"
      />
      <path
        d={SHAPE_PATHS[word]}
        fill={paintBox[s.stroke?.color ?? word].hex}
        clipPath="url(#paint-region)"
      />
    </svg>
  );
}
type SurfaceProps = {
  s: Lesson;
  say: Voice | null;
  party: number;
  beat: Beat | null;
  g: Graphics;
  reduced: boolean;
  ready: boolean;
};

// Only the GPU layer is replaced on a preset change. The illustrated image,
// controls, lesson, audio and room stay mounted underneath until the new frame.
function LiveLayer({ s, say, party, beat, g, reduced, ready }: SurfaceProps) {
  const [can] = useState(supports3D);
  const [roomLoaded, setRoomLoaded] = useState(false),
    [castLoaded, setCastLoaded] = useState(false);
  const onReady = useCallback(() => setCastLoaded(true), []);
  const { liveReady, setFailure } = g;
  const host = useRef<HTMLDivElement>(null);
  const failed = useCallback(
    () => setFailure('La 3D est indisponible. L’atelier continue en mode illustré.'),
    [setFailure],
  );
  useLayoutEffect(() => {
    if (!can) {
      failed();
      return;
    }
    const el = host.current;
    const lost = (event: Event) => {
      event.preventDefault();
      failed();
    };
    el?.addEventListener('webglcontextlost', lost, true);
    return () => el?.removeEventListener('webglcontextlost', lost, true);
  }, [can, failed]);
  useLayoutEffect(() => {
    if (roomLoaded && castLoaded) liveReady();
  }, [roomLoaded, castLoaded, liveReady]);
  if (!can || g.quality === 'illustrated') return null;
  return (
    <div className="live-glass" ref={host}>
      <img
        className="live-room"
        src="/studio/room.webp"
        alt=""
        onLoad={() => setRoomLoaded(true)}
        onError={failed}
      />
      <RenderBoundary fail={failed}>
        <Suspense fallback={null}>
          <Live
            lesson={s}
            say={say}
            party={party}
            beat={beat}
            quality={g.quality}
            reduced={reduced}
            ready={ready}
            onReady={onReady}
          />
        </Suspense>
      </RenderBoundary>
    </div>
  );
}

export function StudioSurface(props: SurfaceProps) {
  const { s, beat, g, reduced } = props;
  const actual = g.active !== 'illustrated';
  const word = s.activity === 'guide' && s.step >= 1 && s.step <= 4 ? colorOf(s.step) : null;
  const plate =
    s.activity === 'paint' ? 'illustrated-empty' : word ? `illustrated-${word}` : 'illustrated';
  return (
    <div
      className="studio-lens"
      data-renderer={actual ? 'live' : g.loading ? 'loading' : 'illustrated'}
      data-beat={beat?.name || 'rest'}
    >
      <div className="stage-art">
        <img
          src={`/studio/${plate}.webp`}
          alt="Ludo, son chevalet et les quatre pots dans son atelier."
          fetchPriority="high"
          draggable="false"
          onError={(e) => {
            const im = e.currentTarget;
            if (!im.src.includes('/art/')) {
              im.src = `/art/studio${word ? '-' + word : ''}.webp`;
            }
          }}
        />
      </div>
      {g.effective !== 'illustrated' && <LiveLayer key={g.epoch} {...props} />}
      {!actual && s.activity === 'paint' && <IllustratedPaint s={s} reduced={reduced} />}
    </div>
  );
}
