// @refresh reset
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import {
  AudioLines,
  Maximize,
  Minimize,
  Monitor,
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
import { PaintPalette } from './Palette';
import { LessonPath } from './Path';
import { useFeedback, Celebration } from './feedback';
import { ClassroomPointer } from './Pointer';
import './classroom.css';
const Pairing = lazy(() => import('./Pairing').then((m) => ({ default: m.Pairing })));
const initial = initialLesson();
const center = { x: 0.5, y: 0.5 };
export default function Classroom() {
  const room = useRoom('screen');
  const s = room.view?.lesson || initial;
  const [pair, setPair] = useState(false);
  const [reset, setReset] = useState(false);
  const [full, setFull] = useState(false);
  const [fullscreenError, setFullscreenError] = useState('');
  const fx = useFeedback(s, room.ready);
  const close = useCallback(() => setPair(false), []);
  const { send } = room;
  useEffect(() => {
    document.title = 'LudoFrench — Les couleurs';
    const changed = () => setFull(!!document.fullscreenElement);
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
    document.addEventListener('fullscreenchange', changed);
    window.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('fullscreenchange', changed);
      window.removeEventListener('keydown', key);
    };
  }, [send]);
  const fullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullscreenError('Utilisez le mode plein écran du navigateur (F11 sur ordinateur).');
    }
  };
  useEffect(() => {
    if (pair && room.view?.teacherOnline) {
      const id = setTimeout(close, 1250);
      return () => clearTimeout(id);
    }
  }, [pair, room.view?.teacherOnline, close]);
  const paired = room.ready && room.view?.teacherOnline;
  const silent = s.muted || s.volume === 0;
  return (
    <div className="classroom">
      <header className="topbar">
        <div className="topbar-inner page-width">
          <div className="brand-cluster">
            <Brand />
            <span className="screen-label">
              <Monitor /> Écran de classe
            </span>
          </div>
          <div className="header-tools">
            <button
              className={`pair-btn ${paired ? 'paired' : ''}`}
              disabled={!room.ready}
              onClick={() => setPair(true)}
            >
              {paired ? <Smartphone /> : <QrCode />}
              <span>{paired ? 'Téléphone connecté' : 'Connecter le téléphone'}</span>
              {paired && <i className="status-dot" />}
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
              aria-label={full ? 'Quitter le plein écran' : 'Plein écran'}
              title="Plein écran"
              onClick={fullscreen}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          </div>
        </div>
      </header>
      <main className="studio-main page-width">
        <Stage
          lesson={s}
          say={fx.say}
          send={send}
          ready={room.ready}
          restart={() => setReset(true)}
        />
        <PaintPalette
          lesson={s}
          say={fx.say}
          ready={room.ready}
          choose={(color) => send({ type: 'swatch', color })}
        />
      </main>
      <LessonPath step={s.step} send={send} ready={room.ready} />
      <ClassroomPointer
        enabled={!!paired}
        spotlight={s.spotlight}
        start={room.view?.pointer || center}
      />
      {fx.party > 0 && <Celebration key={fx.party} />}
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
      {(fx.note || fullscreenError) && (
        <button className="notice" role="status" onClick={() => setFullscreenError('')}>
          {fx.note || fullscreenError}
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
    </div>
  );
}
