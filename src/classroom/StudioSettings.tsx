import { Leaf, SkipForward, Pause, Play, RotateCcw } from 'lucide-react';
import { QUALITIES, QUALITY_NAMES, type Graphics } from '../studio/settings';
import { Dialog } from '../ui/Primitives';
import type { Command, Lesson } from '../../shared/lesson';

export function StudioSettings({
  g,
  s,
  ready,
  send,
  close,
  restart,
}: {
  g: Graphics;
  s: Lesson;
  ready: boolean;
  send: (c: Command) => void;
  close: () => void;
  restart: () => void;
}) {
  return (
    <Dialog title="Réglages de l’atelier" onClose={close} className="studio-settings">
      <fieldset>
        <legend>Qualité de l’image</legend>
        <div className="quality-options">
          {QUALITIES.map((q) => (
            <button
              key={q}
              type="button"
              aria-pressed={g.effective === q}
              onClick={() => g.select(q)}
            >
              {QUALITY_NAMES[q]}
            </button>
          ))}
        </div>
      </fieldset>
      <p>{g.failure || 'Le mode illustré garde toutes les activités sans utiliser la 3D.'}</p>
      <button
        className="btn quiet wide"
        aria-pressed={s.paused}
        disabled={!ready}
        onClick={() => send({ type: 'pause' })}
      >
        {s.paused ? <Play /> : <Pause />}
        {s.paused ? 'Reprendre les animations' : 'Mettre en pause'}
      </button>
      <button className="btn quiet wide" disabled={!ready} onClick={restart}>
        <RotateCcw />
        Recommencer la leçon
      </button>
      <button
        className="btn quiet wide"
        disabled={!ready}
        aria-pressed={s.calm}
        onClick={() => send({ type: 'calm', value: !s.calm })}
      >
        <Leaf />
        Mode calme
      </button>
      <button className="btn quiet wide" disabled={!ready} onClick={() => send({ type: 'skip' })}>
        <SkipForward />
        Passer le geste
      </button>
      <p>
        Le plein écran se lance par un clic sur l’ordinateur de classe. Échap permet de revenir à la
        fenêtre.
      </p>
    </Dialog>
  );
}
