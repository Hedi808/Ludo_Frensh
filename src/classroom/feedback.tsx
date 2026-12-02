import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { socket } from '../lib/room';
import { sound } from '../lib/sound';
import type { Cue, Lesson, Voice } from '../../shared/lesson';

export function useFeedback(lesson: Lesson, ready: boolean) {
  const [say, setSay] = useState<Voice | null>(null);
  const [party, setParty] = useState(0);
  const [note, setNote] = useState('');
  const [locked, setLocked] = useState(false);
  const pending = useRef<Voice | null>(null);
  const voiceTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clipSeq = useRef(0);
  useEffect(() => {
    if (lesson.step !== 9 || lesson.paused) setParty(0);
  }, [lesson.step, lesson.activity, lesson.paused]);
  const speak = useCallback(async (clip: Voice) => {
    const seq = ++clipSeq.current;
    clearTimeout(voiceTimer.current);
    try {
      const duration = await sound.say(clip);
      if (seq !== clipSeq.current || !duration) return;
      setSay(clip);
      voiceTimer.current = setTimeout(() => setSay(null), duration * 1000);
    } catch {
      setNote('Le son ne s’est pas chargé. Réessayez la prononciation.');
    }
  }, []);
  const unlock = useCallback(async () => {
    try {
      const ok = await sound.unlock();
      if (!ok) return;
      if (socket.connected) socket.emit('audio:ready', true);
      setLocked(false);
      if (pending.current) {
        const clip = pending.current;
        pending.current = null;
        void speak(clip);
      }
    } catch {
      setNote('Le navigateur ne peut pas ouvrir la sortie audio.');
    }
  }, [speak]);
  useEffect(() => {
    const gesture = () => {
      if (!sound.ready) void unlock();
    };
    window.addEventListener('pointerdown', gesture, { passive: true });
    window.addEventListener('keydown', gesture);
    if (ready) socket.emit('audio:ready', sound.ready);
    return () => {
      window.removeEventListener('pointerdown', gesture);
      window.removeEventListener('keydown', gesture);
    };
  }, [ready, unlock]);
  useEffect(() => {
    sound.volume(lesson.muted ? 0 : lesson.volume);
  }, [lesson.muted, lesson.volume]);
  useEffect(() => {
    sound.stop();
    clipSeq.current++;
    pending.current = null;
    setSay(null);
    setLocked(false);
    clearTimeout(voiceTimer.current);
  }, [lesson.step, lesson.activity, lesson.muted]);
  useEffect(() => {
    const onCue = (c: Cue) => {
      if (c.kind === 'stop') {
        sound.stop();
        clipSeq.current++;
        pending.current = null;
        clearTimeout(voiceTimer.current);
        setSay(null);
        setLocked(false);
        return;
      }
      if (c.kind === 'celebrate') setParty((p) => p + 1);
      if (lesson.muted || !lesson.volume) return;
      if (c.kind === 'voice') {
        if (!sound.ready) {
          pending.current = c.clip;
          setLocked(true);
          socket.emit('audio:ready', false);
        } else void speak(c.clip);
      } else if (c.kind === 'paint') sound.brush();
      else sound.bell(c.kind === 'celebrate');
    };
    socket.on('cue', onCue);
    return () => {
      socket.off('cue', onCue);
    };
  }, [lesson.muted, lesson.volume, speak]);
  useEffect(() => {
    if (!party) return;
    const end = setTimeout(() => setParty(0), 2600);
    return () => clearTimeout(end);
  }, [party]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(''), 4000);
    return () => clearTimeout(id);
  }, [note]);
  return { say, party, note, locked, unlock };
}

const pieces = Array.from(
  { length: 50 },
  (_, i) =>
    ({
      '--x': `${(i * 37 + 1) % 100}%`,
      '--delay': `${(i % 7) * 0.069}s`,
      '--drift': `${((i * 73) % 180) - 90}px`,
      '--spin': `${(i % 2 ? -1 : 1) * (180 + i * 9)}deg`,
      '--paper': ['#ef6c59', '#f3bb3e', '#5bae85', '#5c59ca', '#80bded'][i % 5],
    }) as CSSProperties,
);
export function Celebration() {
  return (
    <div className="celebration" data-testid="celebration">
      <div className="bravo-ribbon" role="status">
        Bravo les artistes !
      </div>
      <div aria-hidden="true">
        {pieces.map((p, i) => (
          <i key={i} style={p} />
        ))}
      </div>
    </div>
  );
}
