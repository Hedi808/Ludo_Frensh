// @refresh reset
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  Crosshair,
  Eye,
  Hand,
  LogOut,
  MessageCircle,
  PartyPopper,
  Pause,
  Play,
  Square,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Volume2,
  VolumeX,
  WifiOff,
  House,
} from 'lucide-react';
import {
  CHAPTERS,
  COLORS,
  LAST_STEP,
  WORDS,
  SHAPES,
  capital,
  chapterOf,
  colorOf,
  isGame,
  promptOf,
  type Command,
  type Lesson,
} from '../../shared/lesson';
import { Brand, Confirm } from '../ui/Primitives';
import { useRoom } from '../lib/room';
import { JoinClass } from './Join';
import { Touchpad } from './Touchpad';
import { BookGuide } from './BookGuide';
import { subjects } from '../../shared/subjects';
const MotionPanel = lazy(() => import('./MotionPanel').then((m) => ({ default: m.MotionPanel })));
import { PaintTools } from './PaintTools';
import { SoundDesk } from './SoundDesk';
import './teacher.css';

function LessonCue({ lesson: s }: { lesson: Lesson }) {
  const c = colorOf(s.step);
  const phase = chapterOf(s.step);
  const heading =
    phase === 0
      ? 'Bonjour, Ludo !'
      : phase === 3
        ? 'Bravo les artistes !'
        : phase === 1
          ? capital(c!)
          : `Où est le ${c} ?`;
  return (
    <section className={`teacher-cue ${c ? `color-${c}` : ''}`}>
      <div className="cue-meta">
        <span>
          {s.activity === 'paint'
            ? 'Démonstration'
            : s.activity === 'review'
              ? 'Révision'
              : CHAPTERS[phase].name}
        </span>
        <span>Étape {s.step + 1} / 10</span>
      </div>
      <div className="cue-title">
        <h2>
          {s.activity === 'paint'
            ? `Peignons ${SHAPES[c!]} !`
            : s.activity === 'review'
              ? 'Nos quatre couleurs'
              : heading}
        </h2>
        {c ? (
          <img alt="" src={`/art/pot-${c}.webp`} />
        ) : (
          <img className="cue-flower" src="/marque.svg" alt="" />
        )}
      </div>
      {phase === 1 && s.activity === 'guide' && <p className="cue-example">{WORDS[c!].example}</p>}
      <div className="teacher-note">
        <MessageCircle />
        <p>
          {s.activity === 'paint'
            ? 'Choisissez un pot avec la classe. Peignez la forme, puis demandez : « De quelle couleur est-elle ? »'
            : s.activity === 'review'
              ? 'Pointez un pot, attendez les propositions, puis faites entendre son nom.'
              : promptOf(s.step)}
        </p>
      </div>
    </section>
  );
}
// The native thumb must retain the last local edit between socket replies.
// Otherwise Home followed by Right can start from the old 80% and send 85%.
// The percentage caption continues to show the actual room mix.
function MasterFader({
  level,
  live,
  send,
}: {
  level: number;
  live: boolean;
  send: (c: Command, ack: (accepted: boolean) => void) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const lastEdit = useRef(0);
  return (
    <input
      aria-label="Volume de la classe"
      type="range"
      min="0"
      max="100"
      step="5"
      value={draft ?? Math.round(level * 100)}
      disabled={!live}
      onChange={(e) => {
        const next = Number(e.currentTarget.value),
          edit = ++lastEdit.current;
        setDraft(next);
        send({ type: 'volume', value: next / 100 }, () => {
          if (edit === lastEdit.current) setDraft(null);
        });
      }}
    />
  );
}
export default function Teacher() {
  const room = useRoom('teacher');
  const [tab, setTab] = useState<'lesson' | 'pad' | 'motion'>(() => {
    try {
      return sessionStorage.getItem('lf:teacher-tab') === 'lesson' ? 'lesson' : 'pad';
    } catch {
      return 'pad';
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem('lf:teacher-tab', tab === 'lesson' ? 'lesson' : 'pad');
    } catch {
      /* optional */
    }
  }, [tab]);
  const [confirm, setConfirm] = useState<'restart' | 'activity' | 'leave' | null>(null);
  const [ack, setAck] = useState('');
  useEffect(() => {
    document.title = 'Télécommande — LudoFrench';
  }, []);
  useEffect(() => {
    if (!ack) return;
    const t = setTimeout(() => setAck(''), 2100);
    return () => clearTimeout(t);
  }, [ack]);
  const view = room.view;
  useEffect(() => {
    if (view && !view.motionReview && tab === 'motion') setTab('pad');
  }, [view, tab]);
  const s = view?.lesson;
  const studio = s?.subject === 'couleurs' && s.colorPage === 'chevalet',
    home = s?.subject === 'accueil';
  const ending = studio ? s?.step === LAST_STEP : s?.book.phase === 'finish';
  const creative = s?.subject === 'couleurs' && s.colorPage === 'cahier';
  const live = room.ready && !!view?.screenOnline;
  const silent = s?.muted || s?.volume === 0;
  const send = (command: Command) => {
    if (live) room.send(command);
  };
  const doPronounce = () => {
    send({ type: 'pronounce' });
    setAck(
      view?.audioReady
        ? 'Prononciation envoyée à la classe.'
        : 'Touchez « Activer le son » sur l’écran de classe.',
    );
  };
  return (
    <div className="remote-page">
      <header className="remote-header">
        <div className="remote-header-inner">
          <Brand />
          {view ? (
            <span className={`live-badge ${live ? '' : 'disconnected'}`}>
              <i className="status-dot" />
              {live ? 'Connecté' : 'Hors ligne'}
            </span>
          ) : (
            <Smartphone className="remote-phone-mark" />
          )}
        </div>
      </header>
      {!s || !view ? (
        <JoinClass room={room} />
      ) : (
        <main className="remote-main">
          <div className="remote-title">
            <div>
              <div className="class-code-small">
                Classe {view.code.slice(0, 3)} {view.code.slice(3)}
              </div>
              <h1>{s.subject === 'accueil' ? 'Le monde de Ludo' : subjects[s.subject].title}</h1>
            </div>
            <button
              className="icon-btn"
              aria-label="Déconnecter le téléphone"
              onClick={() => setConfirm('leave')}
            >
              <LogOut />
            </button>
          </div>
          {!live && (
            <div className="offline-note" role="status">
              <WifiOff />
              {room.ready
                ? 'Écran de classe déconnecté. Rouvrez-le pour continuer.'
                : 'Connexion interrompue. Reconnexion en cours…'}
            </div>
          )}
          <div className="mode-tabs" role="group" aria-label="Mode de la télécommande">
            <button aria-pressed={tab === 'lesson'} onClick={() => setTab('lesson')}>
              <BookOpen /> Leçon
            </button>
            <button aria-pressed={tab === 'pad'} onClick={() => setTab('pad')}>
              <Hand /> Pavé tactile
            </button>
            {view.motionReview && (
              <button aria-pressed={tab === 'motion'} onClick={() => setTab('motion')}>
                <Crosshair /> Mouvement
              </button>
            )}
          </div>
          {tab === 'pad' ? (
            <Touchpad
              drawing={creative ? s.desk.tool : undefined}
              enabled={live}
              spotlight={s.spotlight}
              toggle={() => send({ type: 'spotlight' })}
            />
          ) : tab === 'motion' && view.motionReview ? (
            <Suspense fallback={<p role="status">Ouverture du capteur…</p>}>
              <MotionPanel
                live={live}
                spotlight={s.spotlight}
                toggle={() => send({ type: 'spotlight' })}
                toPad={() => setTab('pad')}
              />
            </Suspense>
          ) : (
            <>
              {studio ? (
                <>
                  <LessonCue lesson={s} />
                  <PaintTools s={s} live={live} send={send} />
                </>
              ) : (
                <BookGuide s={s} send={send} live={live} />
              )}
              {studio && isGame(s.step) && s.activity === 'guide' && (
                <section className="remote-answers">
                  <h3>Réponse de la classe</h3>
                  <div>
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        className={`answer-color color-${c}`}
                        disabled={!live || s.outcome === 'correct' || s.outcome === 'revealed'}
                        onClick={() => send({ type: 'swatch', color: c })}
                      >
                        {s.choice === c &&
                          (s.outcome === 'revealed' || s.outcome === 'correct') && (
                            <Check size={13} />
                          )}{' '}
                        {c}
                      </button>
                    ))}
                  </div>
                  <p role="status">
                    {s.outcome === 'retry'
                      ? 'Invitez les enfants à essayer encore.'
                      : s.outcome === 'correct'
                        ? 'Bonne réponse ! Continuez quand la classe est prête.'
                        : s.outcome === 'revealed'
                          ? `Réponse révélée : ${colorOf(s.step)}.`
                          : 'Choisissez le pot proposé par les enfants.'}
                  </p>
                </section>
              )}
              <section className="remote-toolbox">
                <h3>Outils de classe</h3>
                <div className="tool-grid">
                  <button
                    className="tool-button"
                    disabled={!live || s.muted || !s.volume || !s.mix.narration}
                    onClick={doPronounce}
                  >
                    <Volume2 /> Prononcer
                  </button>
                  {studio && (
                    <button
                      className="tool-button"
                      disabled={
                        !live ||
                        !isGame(s.step) ||
                        s.activity !== 'guide' ||
                        s.outcome === 'correct'
                      }
                      onClick={() =>
                        send({ type: s.outcome === 'revealed' ? 'hideAnswer' : 'reveal' })
                      }
                    >
                      {s.outcome === 'revealed' ? (
                        <>
                          <EyeOff />
                          Masquer la réponse
                        </>
                      ) : (
                        <>
                          <Eye />
                          Révéler la réponse
                        </>
                      )}
                    </button>
                  )}
                  <button
                    className="tool-button"
                    disabled={!live}
                    onClick={() => {
                      send({ type: 'celebrate' });
                      setAck('Célébration envoyée.');
                    }}
                  >
                    <PartyPopper /> Célébrer
                  </button>
                  <button
                    className={`tool-button ${s.spotlight ? 'on' : ''}`}
                    disabled={!live}
                    aria-pressed={s.spotlight}
                    onClick={() => send({ type: 'spotlight' })}
                  >
                    <Crosshair /> Spot lumineux
                  </button>
                </div>
              </section>
              <div className="remote-transport">
                <button
                  className={`tool-button ${s.paused ? 'on' : ''}`}
                  aria-pressed={s.paused}
                  disabled={!live}
                  onClick={() => send({ type: 'pause' })}
                >
                  {s.paused ? <Play /> : <Pause />}
                  {s.paused ? 'Reprendre' : 'Pause des animations'}
                </button>
                <button
                  className="tool-button"
                  disabled={!live}
                  onClick={() => {
                    send({ type: 'stopSound' });
                    setAck('Lecture arrêtée.');
                  }}
                >
                  <Square />
                  Arrêter le son
                </button>
              </div>
            </>
          )}
          <section className="remote-audio">
            <h3>
              <SlidersHorizontal /> Son de la classe{' '}
              {live && view.speaking && (
                <small className="reading-indicator" role="status">
                  Ludo parle
                </small>
              )}
            </h3>
            <div className="volume-row">
              <button
                className="icon-btn"
                disabled={!live}
                aria-pressed={silent}
                aria-label={silent ? 'Rétablir le son' : 'Couper le son'}
                onClick={() => send({ type: 'mute' })}
              >
                {silent ? <VolumeX /> : <Volume2 />}
              </button>
              <MasterFader
                key={`${view.code}/${live}`}
                level={s.volume}
                live={live}
                send={room.send}
              />
              <span>{silent ? 'Muet' : `${Math.round(s.volume * 100)} %`}</span>
            </div>
          </section>
          {tab === 'lesson' && (
            <>
              <SoundDesk s={s} live={live} send={send} />
              <div className="remote-resets">
                {studio && (
                  <button disabled={!live} onClick={() => setConfirm('activity')}>
                    <CircleHelp /> Recommencer le jeu
                  </button>
                )}
                <button disabled={!live || home} onClick={() => setConfirm('restart')}>
                  <RotateCcw /> Recommencer la leçon
                </button>
              </div>
            </>
          )}
          {!home && (
            <button className="back-guide" disabled={!live} onClick={() => send({ type: 'home' })}>
              <House /> Retour à l’accueil
            </button>
          )}
          <p className="remote-footnote">
            <Smartphone size={14} /> Télécommande de l’enseignant
          </p>
          {tab !== 'motion' && (
            <div className="thumb-dock">
              <div className="remote-navigation">
                <button
                  className="btn quiet"
                  disabled={
                    !live || home || creative || (studio ? s.step === 0 : s.book.phase === 'intro')
                  }
                  onClick={() => send({ type: 'previous' })}
                >
                  <ArrowLeft />
                  Précédent
                </button>
                <button
                  className="btn primary"
                  disabled={!live || home || creative}
                  onClick={() => (ending ? setConfirm('restart') : send({ type: 'next' }))}
                >
                  {ending ? 'Recommencer' : 'Suivant'}
                  <ArrowRight />
                </button>
              </div>
            </div>
          )}
        </main>
      )}
      {ack && (
        <div className="notice" role="status">
          {ack}
        </div>
      )}
      {confirm && (
        <Confirm
          title={
            confirm === 'leave'
              ? 'Quitter la classe ?'
              : confirm === 'restart'
                ? 'Recommencer la leçon ?'
                : 'Recommencer le jeu ?'
          }
          detail={
            confirm === 'leave'
              ? 'La leçon restera ouverte sur l’écran de classe.'
              : confirm === 'restart'
                ? 'La classe reviendra à l’introduction. Votre téléphone restera connecté.'
                : 'Les quatre questions reprendront au premier pot à trouver.'
          }
          label={confirm === 'leave' ? 'Déconnecter' : 'Recommencer'}
          onClose={() => setConfirm(null)}
          onConfirm={() => {
            if (confirm === 'leave') {
              room.leave();
              setTab('pad');
            } else send({ type: confirm === 'restart' ? 'restart' : 'restartActivity' });
          }}
        />
      )}
    </div>
  );
}
