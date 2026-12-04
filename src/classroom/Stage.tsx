import {
  ArrowRight,
  Brush,
  Ear,
  Hand,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  capital,
  chapterOf,
  colorOf,
  isColor,
  SHAPES,
  WORDS,
  type Command,
  type Lesson,
  type Voice,
} from '../../shared/lesson';
import { Underline } from '../ui/Primitives';
import { StudioSurface } from '../studio/StudioSurface';
import { PlateLabel } from '../studio/PlateLabel';
import { controlId } from '../studio/input';
import type { Graphics } from '../studio/settings';
import { PaintPalette } from './Palette';
import type { Beat } from '../../shared/studioMix';
import { usePaintPhase } from './usePaintPhase';

type Props = {
  lesson: Lesson;
  say: Voice | null;
  party: number;
  beat: Beat | null;
  ready: boolean;
  send: (c: Command) => void;
  restart: () => void;
  graphics: Graphics;
  reduced: boolean;
};
export function Stage({
  lesson: s,
  say,
  party,
  beat,
  ready,
  send,
  restart,
  graphics,
  reduced,
}: Props) {
  const paintPhase = usePaintPhase(s.stroke, reduced || s.calm);
  const phase = chapterOf(s.step),
    word = colorOf(s.step),
    demo = s.activity === 'paint',
    review = s.activity === 'review',
    solved = ['correct', 'revealed'].includes(s.outcome);
  const label = demo
    ? 'Démonstration'
    : review
      ? 'Révision'
      : phase === 0
        ? 'L’atelier de Ludo'
        : phase === 1
          ? `Couleur ${s.step} sur 4`
          : phase === 2
            ? `Jeu ${s.step - 4} sur 4`
            : 'Tous ensemble';
  const speech = s.paused
    ? 'Petite pause'
    : say && isColor(say)
      ? `${capital(say)} !`
      : say?.startsWith('find-')
        ? 'Écoutons…'
        : say === 'again'
          ? 'Encore une fois.'
          : say === 'yes' || say === 'bravo'
            ? 'Bravo !'
            : demo
              ? s.stroke
                ? paintPhase === 'done'
                  ? 'Voilà !'
                  : paintPhase === 'pickup'
                    ? 'Au pinceau !'
                    : 'Je peins !'
                : 'À vos pinceaux !'
              : review
                ? 'À vous !'
                : phase === 0
                  ? 'Bonjour !'
                  : phase === 2
                    ? s.outcome === 'retry'
                      ? 'Encore !'
                      : s.outcome === 'revealed'
                        ? 'Voilà !'
                        : solved
                          ? 'Bravo !'
                          : 'À vous !'
                    : phase === 3
                      ? 'Bravo !'
                      : 'Répétons !';
  const desc = demo
    ? s.stroke
      ? paintPhase === 'done'
        ? 'De quelle couleur est la forme ?'
        : s.paused
          ? 'Le pinceau attend la classe.'
          : 'Suivez le pinceau de Ludo.'
      : s.pigment
        ? 'Touchez la toile pour peindre.'
        : 'Choisissez un pot de peinture.'
    : review
      ? 'Touchez les pots. Répétons leurs noms !'
      : phase === 0
        ? 'Découvrons les couleurs avec Ludo !'
        : phase === 1
          ? WORDS[word!].example
          : phase === 2
            ? s.outcome === 'retry'
              ? 'Regardons encore les pots de peinture.'
              : solved
                ? `C’est le pot ${word} !`
                : 'Montrez le bon pot de peinture.'
            : 'Quatre couleurs à peindre et à partager.';
  return (
    <main
      className="stage"
      data-testid="stage"
      data-step={s.step}
      data-activity={s.activity}
      data-paint-phase={paintPhase}
      aria-label="Atelier de la classe"
    >
      <div
        className={`stage-world phase-${phase} ${demo ? 'painting' : ''}`}
        data-rest={
          s.step === 0 &&
          !s.paused &&
          !say &&
          !party &&
          !reduced &&
          !s.calm &&
          graphics.effective !== 'low' &&
          beat?.name !== 'skip'
        }
      >
        <StudioSurface
          s={s}
          say={say}
          party={party}
          beat={beat}
          g={graphics}
          reduced={reduced || s.calm}
          ready={ready}
        />
        <div className="beam-grains" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="studio-speech" data-voice={!!say} key={speech}>
          {say && (
            <span className="voice-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          {speech}
        </div>
        <div
          key={`${s.step}/${s.activity}`}
          className={`slate-copy ${word ? `study-${word}` : ''}`}
        >
          {beat &&
            ['word', 'ask', 'revise', 'studio', 'finale'].includes(beat.name) &&
            !s.calm &&
            !reduced &&
            !s.paused && <i key={beat.at} className="chalk-turn" aria-hidden="true" />}
          <div className="slate-caption">
            {demo ? (
              <Brush />
            ) : review ? (
              <Ear />
            ) : phase === 2 ? (
              <Hand />
            ) : phase === 3 ? (
              <Sparkles />
            ) : (
              <Palette />
            )}
            {label}
          </div>
          <h1
            aria-live="polite"
            className={demo || review || phase > 1 ? 'slate-question' : 'slate-title'}
          >
            {demo ? (
              <>
                Peignons
                <br />
                {SHAPES[word!]} !
              </>
            ) : review ? (
              <>
                Nos quatre
                <br />
                couleurs
              </>
            ) : phase === 0 ? (
              <>
                Les
                <br />
                <span className="chalk-word">
                  couleurs
                  <Underline />
                </span>
              </>
            ) : phase === 1 ? (
              <span className="chalk-word">
                {word}
                <Underline />
              </span>
            ) : phase === 2 ? (
              <>
                Où est
                <br />
                le {word} ?
              </>
            ) : (
              <>
                Bravo,
                <br />
                les artistes !
              </>
            )}
          </h1>
          <p className="stage-description" role="status">
            {desc}
          </p>
          <div className="slate-actions">
            {demo ? (
              <>
                <button
                  data-remote
                  className="chalk-primary"
                  disabled={!ready || !s.pigment || s.paused}
                  onClick={() => send({ type: 'applyPaint' })}
                >
                  <Brush />
                  {s.stroke ? 'Repeindre' : 'Peindre'}
                </button>
                <button
                  className="chalk-link"
                  data-remote
                  disabled={!ready}
                  onClick={() => send({ type: 'backToLesson' })}
                >
                  Retour
                </button>
              </>
            ) : review ? (
              <button
                data-remote
                className="chalk-primary"
                disabled={!ready}
                onClick={() => send({ type: s.step === 8 ? 'next' : 'backToLesson' })}
              >
                Terminer <ArrowRight />
              </button>
            ) : phase === 0 ? (
              <button
                data-remote
                className="chalk-primary"
                disabled={!ready}
                onClick={() => send({ type: 'next' })}
              >
                <Play fill="currentColor" />
                Commencer
              </button>
            ) : phase === 3 ? (
              <>
                <button
                  data-remote
                  className="chalk-primary"
                  onClick={() => send({ type: 'review' })}
                  disabled={!ready}
                >
                  <Palette />
                  Réviser
                </button>
                <button className="chalk-link" disabled={!ready} onClick={restart}>
                  <RotateCcw />
                  Recommencer
                </button>
              </>
            ) : solved ? (
              <>
                <button
                  data-remote
                  className="chalk-primary"
                  disabled={!ready}
                  onClick={() => send({ type: 'next' })}
                >
                  Continuer <ArrowRight />
                </button>
                {s.step === 8 && (
                  <button
                    className="chalk-link"
                    data-remote
                    onClick={() => send({ type: 'review' })}
                    disabled={!ready}
                  >
                    Réviser
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  data-remote
                  className="chalk-primary"
                  disabled={!ready || s.muted || !s.volume}
                  onClick={() => send({ type: 'pronounce' })}
                >
                  <Volume2 />
                  {phase === 2 ? 'Écouter la question' : 'Écouter'}
                </button>
                {phase === 1 && (
                  <button
                    data-remote
                    className="chalk-link"
                    disabled={!ready}
                    onClick={() => send({ type: 'demo' })}
                  >
                    <Brush />
                    Peindre
                  </button>
                )}
              </>
            )}
            {phase === 0 && !review && (
              <button
                className="chalk-link"
                data-remote
                disabled={!ready || s.muted || !s.volume || !s.mix.narration}
                onClick={() => send({ type: 'pronounce' })}
              >
                <Volume2 />
                Écouter Ludo
              </button>
            )}
          </div>
        </div>
        {demo && (
          <>
            <button
              data-remote
              id={controlId('canvas')}
              className="canvas-key"
              disabled={!ready || !s.pigment || s.paused}
              aria-label="Appliquer la peinture sur la toile"
              onClick={() => send({ type: 'applyPaint' })}
            >
              <Brush /> La toile
            </button>
            {graphics.active === 'illustrated' && <PlateLabel target="canvas" />}
          </>
        )}
        <PaintPalette
          illustrated={graphics.active === 'illustrated'}
          lesson={s}
          say={say}
          ready={ready}
          choose={(c) => send({ type: 'swatch', color: c })}
        />
      </div>
    </main>
  );
}
