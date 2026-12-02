// @refresh reset
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  AudioLines,
  Maximize,
  Minimize,
  Settings2,
  QrCode,
  Smartphone,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { initialLesson } from '../../shared/lesson';
import { useRoom } from '../lib/room';
import { Brand, Confirm } from '../ui/Primitives';
import { Stage } from './Stage';
import { LessonPath } from './Path';
import { useFeedback, Celebration } from './feedback';
import { ClassroomPointer } from './Pointer';
import { usePresentation } from './usePresentation';
import { useGraphics, useReducedMotion } from '../studio/settings';
import { StudioSettings } from './StudioSettings';
import './classroom.css';
const Pairing = lazy(() => import('./Pairing').then((m) => ({ default: m.Pairing })));
const initial = initialLesson();
const center = { x: 0.5, y: 0.5 };
export default function Classroom() {
  const room = useRoom('screen');
  const s = room.view?.lesson || initial;
  const [pair, setPair] = useState(false);
  const [reset, setReset] = useState(false);
  const [settings, setSettings] = useState(false);
  const graphics = useGraphics(),
    reduced = useReducedMotion();
  const presentation = usePresentation();
  const fx = useFeedback(s, room.ready, room.view?.code, reduced);
  const close = useCallback(() => setPair(false), []);
  const { send } = room;
  useEffect(() => {
    document.title = 'LudoFrench — Les couleurs';
    const key = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement)?.matches('input,textarea,select')
      )
        return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        send({ type: e.key === 'ArrowRight' ? 'next' : 'previous' });
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
    };
  }, [send]);
  useEffect(() => {
    if (pair && room.view?.teacherOnline) {
      const id = setTimeout(close, 1250);
      return () => clearTimeout(id);
    }
  }, [pair, room.view?.teacherOnline, close]);
  const paired = room.ready && room.view?.teacherOnline;
  const silent = s.muted || s.volume === 0;
  return (
    <div
      className="classroom"
      data-presentation={presentation.mode}
      data-calm={s.calm}
      data-quiet={s.calm || reduced}
      data-speaking={fx.say || ''}
    >
      <header className="topbar">
        <div className="topbar-inner page-width">
          <div className="brand-cluster">
            <Brand />
          </div>
          <div className="header-tools">
            <button
              className={`pair-btn ${paired ? 'paired' : ''}`}
              aria-label={paired ? 'Téléphone connecté' : 'Connecter le téléphone'}
              disabled={!room.ready}
              onClick={() => setPair(true)}
            >
              {paired ? <Smartphone /> : <QrCode />}
              <span>{paired ? 'Connecté' : 'Télécommande'}</span>
              {paired && <i className="status-dot" />}
            </button>
            <button
              className="icon-btn"
              aria-label="Réglages de l’atelier"
              title="Réglages de l’atelier"
              onClick={() => setSettings(true)}
            >
              <Settings2 />
            </button>
            <button
              className="icon-btn audio-control"
              aria-pressed={silent}
              disabled={!room.ready}
              aria-label={silent ? 'Rétablir le son' : 'Couper le son'}
              title={silent ? 'Rétablir le son' : 'Couper le son'}
              onClick={() => send({ type: 'mute' })}
            >
              {silent ? <VolumeX /> : <Volume2 />}
            </button>
            <button
              className="icon-btn fullscreen-btn"
              aria-label={presentation.label}
              aria-pressed={presentation.mode !== 'window'}
              title={`${presentation.label} · Clic sur l’ordinateur de classe`}
              onClick={(event) => void presentation.toggle(event.nativeEvent.isTrusted)}
            >
              {presentation.mode !== 'window' ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
      </header>
      <Stage
        lesson={s}
        say={fx.say}
        send={send}
        ready={room.ready}
        restart={() => setReset(true)}
        party={fx.party}
        beat={fx.beat}
        graphics={graphics}
        reduced={reduced}
      />
      <LessonPath step={s.step} send={send} ready={room.ready} />
      <ClassroomPointer
        enabled={!!paired}
        spotlight={s.spotlight}
        start={room.view?.pointer || center}
      />
      {fx.party > 0 && (
        <Celebration key={fx.party} name={fx.beat?.name} quiet={s.calm || reduced} />
      )}
      {fx.locked && (
        <button className="sound-unlock btn primary" onClick={() => void fx.unlock()}>
          <AudioLines /> Activer le son en classe
        </button>
      )}
      {(room.status === 'offline' || room.status === 'error') && (
        <div className="connection-banner" role="status">
          <WifiOff size={17} />
          {room.error || 'Connexion interrompue. Reconnexion en cours…'}
        </div>
      )}
      {(fx.note || presentation.message) && (
        <button className="notice" role="status" onClick={presentation.dismiss}>
          {fx.note || presentation.message}
        </button>
      )}
      {pair && room.view && (
        <Suspense fallback={null}>
          <Pairing view={room.view} close={close} />
        </Suspense>
      )}
      {reset && (
        <Confirm
          title="Recommencer la leçon ?"
          detail="L’atelier reviendra à l’introduction. Le téléphone restera connecté."
          label="Recommencer"
          onClose={() => setReset(false)}
          onConfirm={() => send({ type: 'restart' })}
        />
      )}
      {settings && (
        <StudioSettings
          g={graphics}
          s={s}
          send={send}
          ready={room.ready}
          close={() => setSettings(false)}
          restart={() => {
            setSettings(false);
            setReset(true);
          }}
        />
      )}
    </div>
  );
}
