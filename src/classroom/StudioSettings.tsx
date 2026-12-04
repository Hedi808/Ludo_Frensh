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
              aria-pressed={
                (s.subject === 'couleurs' && s.colorPage === 'chevalet' ? g.active : g.quality) ===
                q
              }
              onClick={() => g.select(q)}
            >
              {QUALITY_NAMES[q]}
            </button>
          ))}
        </div>
      </fieldset>
      <p role="status">
        {s.subject !== 'couleurs' || s.colorPage !== 'chevalet'
          ? 'L’imagier et le cahier restent illustrés. La 3D est réservée au chevalet de Ludo.'
          : g.failure ||
            (g.loading
              ? `Chargement de la 3D (${QUALITY_NAMES[g.quality]}). L’illustration reste interactive.`
              : g.active === 'illustrated'
                ? 'Mode illustré actif. Touchez un pot ou la toile comme en 3D.'
                : `3D active · ${QUALITY_NAMES[g.active]}.`)}
      </p>
      {s.subject === 'couleurs' && s.colorPage === 'chevalet' && (
        <button
          className="btn quiet wide"
          disabled={!ready}
          onClick={() => {
            send({ type: 'colorPage', page: 'nuancier' });
            close();
          }}
        >
          Revenir au nuancier
        </button>
      )}
      <button
        className="btn quiet wide"
        aria-pressed={s.paused}
        disabled={!ready}
        onClick={() => send({ type: 'pause' })}
      >
        {s.paused ? <Play /> : <Pause />}
        {s.paused ? 'Reprendre les animations' : 'Mettre en pause'}
      </button>
      <button
        className="btn quiet wide"
        disabled={!ready || s.subject === 'accueil'}
        onClick={restart}
      >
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
