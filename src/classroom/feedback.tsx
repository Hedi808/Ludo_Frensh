import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { socket } from '../lib/room';
import { sound } from '../lib/sound';
import { studioTime } from '../lib/studioClock';
import { PAINT_MS, paintFraction, type Cue, type Lesson, type Voice } from '../../shared/lesson';
import type { Beat, BeatName } from '../../shared/studioMix';
import type { Effect } from '../lib/foley';
import type { RoomView } from '../../shared/protocol';
const noises: Partial<Record<BeatName, Effect>> = {
  word: 'page',
  ask: 'page',
  welcome: 'tap',
  studio: 'page',
  revise: 'page',
  select: 'pot',
  dip: 'dip',
  retry: 'again',
  reveal: 'reveal',
  clear: 'tap',
};
const arrivals = new Set<BeatName>([
  'word',
  'ask',
  'welcome',
  'studio',
  'revise',
  'finale',
  'clear',
  'skip',
]);
export function useFeedback(
  lesson: Lesson,
  ready: boolean,
  code: string | undefined,
  reduced: boolean,
) {
  const say = useSyncExternalStore(sound.subscribe, sound.voice),
    [beat, setBeat] = useState<Beat | null>(null),
    [party, setParty] = useState(0),
    [note, setNote] = useState(''),
    [locked, setLocked] = useState(false);
  const pending = useRef<Voice | null>(null),
    state = useRef(lesson),
    quiet = useRef(reduced),
    lastBeat = useRef<Beat | null>(null),
    seen = useRef('');
  quiet.current = reduced;
  const dryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancel = useCallback(() => {
    clearTimeout(dryTimer.current);
    sound.stop();
    pending.current = null;
    setLocked(false);
    setParty(0);
  }, []);
  const speak = useCallback((clip: Voice) => {
    void sound
      .say(clip)
      .catch(() => setNote('Le son ne s’est pas chargé. Réessayez la prononciation.'));
  }, []);
  const unlock = useCallback(async () => {
    try {
      if (!(await sound.unlock())) return;
      socket.emit('audio:ready', true);
      setLocked(false);
      if (pending.current) {
        const clip = pending.current;
        pending.current = null;
        speak(clip);
      }
    } catch {
      setNote('Le navigateur ne peut pas ouvrir la sortie audio.');
    }
  }, [speak]);
  useLayoutEffect(() => {
    state.current = lesson;
    sound.configure(lesson, reduced || lesson.calm);
  }, [lesson, reduced]);
  useEffect(() => {
    const gesture = () => {
      if (ready && !sound.ready) void unlock();
    };
    window.addEventListener('pointerdown', gesture, { passive: true });
    window.addEventListener('keydown', gesture);
    if (ready) {
      socket.emit('audio:ready', sound.ready);
      if (code && seen.current !== code) {
        seen.current = code;
        let first = true;
        try {
          first = sessionStorage.getItem('lf:greeting') !== code;
          sessionStorage.setItem('lf:greeting', code);
        } catch {
          /* optional */
        }
        if (first && state.current.step === 0) setBeat({ name: 'welcome', at: studioTime() });
      }
    }
    return () => {
      window.removeEventListener('pointerdown', gesture);
      window.removeEventListener('keydown', gesture);
    };
  }, [ready, code, unlock]);
  useEffect(() => {
    if (!ready) {
      cancel();
      setBeat(null);
      return;
    }
    // Apply each broadcast in socket order. A cue can arrive in the same JS turn
    // as its snapshot, before React has committed the new lesson.
    const snapshot = (v: RoomView) => {
      const s = v.lesson,
        old = state.current;
      state.current = s;
      if (
        s.step !== old.step ||
        s.subject !== old.subject ||
        s.colorPage !== old.colorPage ||
        s.book.turn !== old.book.turn ||
        s.activity !== old.activity ||
        s.muted !== old.muted ||
        !s.volume ||
        (s.paused && !old.paused)
      ) {
        cancel();
      }
      if (s.paused && !old.paused && lastBeat.current?.name !== 'paint') {
        lastBeat.current = null;
        setBeat(null);
      }
      if (!s.mix.narration) {
        pending.current = null;
        setLocked(false);
      }
      sound.configure(s, quiet.current || s.calm);
    };
    const cue = (c: Cue) => {
      const s = state.current;
      if (c.kind === 'beat') {
        if (studioTime() - c.beat.at > 3000) return;
        const n = c.beat.name;
        if (
          n === 'effort' &&
          (s.paused ||
            (s.colorPage === 'chevalet' &&
              s.activity === 'paint' &&
              s.stroke &&
              paintFraction(s.stroke, studioTime()) < 1))
        )
          return;
        if (arrivals.has(n) || n === 'paint') {
          cancel();
        }
        if (n !== 'skip') sound.resumeBeds();
        lastBeat.current = c.beat;
        setBeat(c.beat);
        if (n === 'correct' && !s.paused) setParty(c.beat.at);
        const fx = noises[n];
        if (fx) sound.effect(fx);
        return;
      }
      if (c.kind === 'stop') {
        cancel();
        return;
      }
      if (c.kind === 'celebrate') {
        if (
          s.paused ||
          (s.colorPage === 'chevalet' &&
            s.activity === 'paint' &&
            s.stroke &&
            paintFraction(s.stroke, studioTime()) < 1)
        )
          return;
        setParty(studioTime());
        sound.effect(lastBeat.current?.name === 'finale' ? 'finish' : 'effort');
        return;
      }
      if (s.muted || !s.volume) return;
      if (c.kind === 'voice') {
        if (!s.mix.narration) return;
        if (!sound.ready) {
          pending.current = c.clip;
          setLocked(true);
          socket.emit('audio:ready', false);
        } else speak(c.clip);
      } else if (c.kind === 'paint' && s.stroke) {
        sound.effect('brush', (paintFraction(s.stroke, studioTime()) * PAINT_MS) / 1000);
      } else if (c.kind === 'chime') sound.effect('yes');
    };
    const audioEdge = () => {
      if (socket.connected) {
        socket.emit('audio:ready', sound.ready);
        socket.emit('audio:speaking', !!sound.voice());
      }
    };
    const off = sound.subscribe(audioEdge);
    socket.on('view', snapshot).on('cue', cue);
    return () => {
      off();
      socket.off('view', snapshot).off('cue', cue);
      sound.stop();
      pending.current = null;
    };
  }, [ready, cancel, speak]);
  useEffect(() => {
    if (!party) return;
    const t = setTimeout(() => setParty(0), beat?.name === 'correct' ? 1050 : 2050);
    return () => clearTimeout(t);
  }, [party, beat?.name]);
  useEffect(() => {
    if (
      !ready ||
      beat?.name !== 'paint' ||
      !lesson.stroke ||
      lesson.paused ||
      lesson.calm ||
      reduced
    )
      return;
    const p = paintFraction(lesson.stroke, studioTime());
    if (p >= 1) return;
    dryTimer.current = setTimeout(() => sound.effect('dry'), (1 - p) * PAINT_MS + 5);
    return () => clearTimeout(dryTimer.current);
  }, [ready, beat, lesson.stroke?.take, lesson.stroke?.since, lesson.paused, lesson.calm, reduced]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(''), 4000);
    return () => clearTimeout(t);
  }, [note]);
  return { say, beat, party, note, locked, unlock };
}
const pieces = Array.from(
  { length: 18 },
  (_, i) =>
    ({
      '--x': `${(i * 37 + 1) % 100}%`,
      '--delay': `${(i % 4) * 0.045}s`,
      '--drift': `${((i * 73) % 110) - 55}px`,
      '--spin': `${(i % 2 ? 1 : -1) * 112}deg`,
      '--paper': ['#ef6c59', '#f3bb3e', '#5bae85', '#689ac5'][i % 4],
    }) as CSSProperties,
);
export function Celebration({
  name,
  quiet,
  studio,
}: {
  name: BeatName | undefined;
  quiet: boolean;
  studio: boolean;
}) {
  const correct = name === 'correct';
  return (
    <div className={`celebration ${correct ? 'little-reward' : ''}`} data-testid="celebration">
      <div className="bravo-ribbon" role="status">
        {correct
          ? 'Bien trouvé !'
          : name === 'finale' && studio
            ? 'Bravo les artistes !'
            : 'Bravo à toute la classe !'}
      </div>
      {!quiet && !correct && (
        <div aria-hidden="true">
          {pieces.map((s, i) => (
            <i key={i} style={s} />
          ))}
        </div>
      )}
    </div>
  );
}
