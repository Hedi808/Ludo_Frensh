import { useEffect, useRef, useState } from 'react';
import { Brush, Crosshair, Hand, LocateFixed, SlidersHorizontal } from 'lucide-react';
import { PRESS_LIFETIME_MS, type Point } from '../../shared/protocol';
import { socket } from '../lib/room';
import { studioTime } from '../lib/studioClock';
import { tuning, type Tuning } from './motion/mapping';
import { browserSensors, MotionSensor, type SensorState } from './motion/sensor';

const guidance: Record<SensorState, [string, string]> = {
  off: ['Mouvement désactivé', 'Activez le capteur pour viser avec le téléphone.'],
  requesting: ['Autorisation demandée', 'Autorisez le mouvement dans la fenêtre du navigateur.'],
  denied: [
    'Accès au capteur refusé',
    'Utilisez le pavé tactile, ou autorisez le mouvement dans les réglages de ce site puis réessayez.',
  ],
  unsupported: [
    'Capteur indisponible',
    'Ce navigateur ne propose pas de capteur d’orientation. Le pavé tactile reste disponible.',
  ],
  insecure: [
    'Connexion HTTPS requise',
    'Le mouvement nécessite une adresse HTTPS de confiance sur ce téléphone. Vous pouvez déjà utiliser le pavé tactile.',
  ],
  waiting: [
    'En attente du capteur',
    'Accès au mouvement ouvert. Bougez légèrement le téléphone pour obtenir une mesure.',
  ],
  calibrate: [
    'Prêt à calibrer',
    'Tenez le téléphone comme une télécommande, écran vers le haut. Visez le centre de la projection avec le bord supérieur. Gardez la main immobile et touchez Calibrer.',
  ],
  level: [
    'Abaissez le téléphone',
    'Visez le centre de la projection plutôt que le sol ou le plafond, puis calibrez.',
  ],
  ready: [
    'Pointeur prêt',
    'Bougez doucement le poignet pour viser. Appuyez sur Sélectionner / Peindre pour agir.',
  ],
  silent: [
    'Aucune mesure récente',
    'Le capteur ne répond pas. Réactivez-le et bougez légèrement le téléphone, ou utilisez le pavé tactile.',
  ],
  suspended: ['Mouvement en veille', 'Réactivez le mouvement pour reprendre la visée.'],
};
const PREF = 'lf:motion-tuning:v1';
function loadTuning() {
  try {
    return tuning(JSON.parse(localStorage.getItem(PREF) || 'null'));
  } catch {
    return tuning(null);
  }
}
let sequence = 0; // monotonic across panel remounts; the server also binds presses to the current socket id

type Props = { spotlight: boolean; toggle: () => void; toPad: () => void };
export function MotionPanel({ live, ...props }: Props & { live: boolean }) {
  if (!live)
    return (
      <section className="motion-panel">
        <h2>Visée en pause</h2>
        <p>La connexion à la classe doit être rétablie avant de calibrer.</p>
        <Fallback go={props.toPad} />
      </section>
    );
  return <ActiveMotion key={socket.id} {...props} />;
}
function Fallback({ go }: { go: () => void }) {
  return (
    <button type="button" className="tool-button motion-fallback" onClick={go}>
      <Hand /> Utiliser le pavé tactile
    </button>
  );
}

function ActiveMotion({ spotlight, toggle, toPad }: Props) {
  const reticle = useRef<HTMLDivElement>(null),
    mounted = useRef(false);
  const [preferences, setPreferences] = useState(loadTuning);
  const [status, setStatus] = useState<SensorState | null>(null);
  const [receipt, setReceipt] = useState('');
  const pending = useRef(0),
    lastPress = useRef(-Infinity);
  const pressed = useRef<{ point: Point; at: number } | null>(null);
  const [connection] = useState(() => socket.id);
  const [sensor] = useState(
    () =>
      new MotionSensor(
        browserSensors(),
        (s) => {
          if (mounted.current) {
            setStatus(s);
            setReceipt('');
          }
          pending.current = 0;
          pressed.current = null;
        },
        (p) => {
          reticle.current?.style.setProperty('--aim-x', `${p.x * 100}%`);
          reticle.current?.style.setProperty('--aim-y', `${p.y * 100}%`);
          if (socket.connected && socket.id === connection) socket.volatile.emit('pointer:aim', p);
        },
        () => {
          if (socket.connected && socket.id === connection) socket.emit('pointer:idle');
        },
      ),
  );
  const state = status ?? sensor.state;
  useEffect(() => {
    mounted.current = true;
    const stop = () => sensor.stop();
    socket.on('disconnect', stop);
    return () => {
      mounted.current = false;
      socket.off('disconnect', stop);
      stop();
    };
  }, [sensor]);
  useEffect(() => {
    sensor.mapper.settings = preferences;
    try {
      localStorage.setItem(PREF, JSON.stringify(preferences));
    } catch {
      /* optional */
    }
  }, [preferences, sensor]);
  function select(pointerClick: boolean) {
    const current = sensor.selection(),
      now = performance.now();
    const contact = pointerClick ? pressed.current : null;
    pressed.current = null;
    if (
      !connection ||
      socket.id !== connection ||
      !socket.connected ||
      !current ||
      pending.current ||
      now - lastPress.current < 200
    )
      return;
    const at = contact?.at ?? studioTime();
    if (studioTime() - at >= PRESS_LIFETIME_MS) {
      setReceipt('Appui trop long. Visez et touchez de nouveau.');
      return;
    }
    const seq = ++sequence;
    pending.current = seq;
    lastPress.current = now;
    setReceipt('Envoi…');
    // Keep the point under the reticle at finger-down. A normal click commits it
    // once (keyboard uses the current aim); transport id and expiry fence a late packet.
    socket
      .timeout(PRESS_LIFETIME_MS)
      .emit(
        'pointer:select',
        { ...(contact?.point ?? current), connection, seq, at },
        (err, ok) => {
          if (!mounted.current || pending.current !== seq) return;
          pending.current = 0;
          setReceipt(
            !err && ok
              ? 'Sélection envoyée à la classe.'
              : 'Envoi non confirmé. Vérifiez la projection.',
          );
        },
      );
  }
  const ready = state === 'ready';
  const canEnable = ['off', 'denied', 'silent', 'suspended'].includes(state);
  const [title, hint] = guidance[state];
  const update = (key: keyof Tuning, value: number | boolean) =>
    setPreferences((v) => tuning({ ...v, [key]: value }));
  return (
    <section className="motion-panel" aria-label="Contrôle par mouvement" data-sensor={state}>
      <div className="motion-slate">
        <div className="motion-heading">
          <h2>Viser l’atelier</h2>
          <Crosshair aria-hidden="true" />
        </div>
        <div className="aim-map" ref={reticle} aria-hidden="true">
          <i className="aim-dot" />
        </div>
        <p className="sensor-caption" role="status">
          <i />
          {title}
        </p>
      </div>
      <p className="motion-hint">{hint}</p>
      {canEnable && (
        <button
          type="button"
          className="btn motion-enable"
          onClick={() => {
            void sensor.enable();
          }}
        >
          Activer le mouvement
        </button>
      )}
      {(state === 'calibrate' || state === 'level') && (
        <button type="button" className="btn motion-enable" onClick={() => sensor.calibrate()}>
          <LocateFixed /> Calibrer
        </button>
      )}
      {ready ? (
        <div className="motion-tools">
          <button
            className="tool-button"
            onClick={() => {
              sensor.calibrate();
              if (sensor.state === 'ready') setReceipt('Pointeur recentré.');
            }}
          >
            <LocateFixed /> Recentrer
          </button>
          <button className="tool-button" aria-pressed={spotlight} onClick={toggle}>
            <Crosshair /> Spot lumineux
          </button>
        </div>
      ) : (
        <Fallback go={toPad} />
      )}
      <details className="aim-settings">
        <summary>
          <SlidersHorizontal /> Réglages de la visée
        </summary>
        <div>
          <label className="desk-fader">
            <span>
              Sensibilité <output>× {preferences.sensitivity.toLocaleString('fr-FR')}</output>
            </span>
            <input
              type="range"
              min="0.5"
              max="2"
              step="0.1"
              value={preferences.sensitivity}
              onChange={(e) => update('sensitivity', e.target.valueAsNumber)}
            />
          </label>
          <label className="desk-fader">
            <span>
              Zone neutre <output>{preferences.deadZone.toLocaleString('fr-FR')}°</output>
            </span>
            <input
              type="range"
              min="0"
              max="4"
              step="0.2"
              value={preferences.deadZone}
              onChange={(e) => update('deadZone', e.target.valueAsNumber)}
            />
          </label>
          <label className="invert-axis">
            <input
              type="checkbox"
              checked={preferences.invertX}
              onChange={(e) => update('invertX', e.target.checked)}
            />{' '}
            Inverser gauche et droite
          </label>
          <label className="invert-axis">
            <input
              type="checkbox"
              checked={preferences.invertY}
              onChange={(e) => update('invertY', e.target.checked)}
            />{' '}
            Inverser haut et bas
          </label>
          {ready && (
            <button className="tool-button" onClick={() => sensor.recalibrate()}>
              Recalibrer
            </button>
          )}
        </div>
      </details>
      {ready && (
        <div className="thumb-dock motion-dock">
          <div role="status" className="motion-receipt">
            {receipt || 'Visez un pot, la toile ou un bouton.'}
          </div>
          <button
            className="btn motion-trigger"
            onPointerDown={(e) => {
              if (e.isPrimary && e.button === 0) {
                const point = sensor.selection();
                pressed.current = point ? { point, at: studioTime() } : null;
              }
            }}
            onPointerCancel={() => {
              pressed.current = null;
            }}
            onClick={(e) => select(e.detail > 0)}
            onKeyDown={(e) => {
              if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
            }}
          >
            <Brush /> Sélectionner / Peindre
          </button>
        </div>
      )}
    </section>
  );
}
