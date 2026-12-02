import {
  ArrowRight,
  AudioLines,
  Brush,
  Check,
  Palette,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  capital,
  chapterOf,
  colorOf,
  isColor,
  WORDS,
  type Command,
  type Lesson,
  type Voice,
} from '../../shared/lesson';
import { Underline } from '../ui/Primitives';

interface Props {
  lesson: Lesson;
  say: Voice | null;
  send: (c: Command) => void;
  ready: boolean;
  restart: () => void;
}
export function Stage({ lesson: s, say, send, ready, restart }: Props) {
  const phase = chapterOf(s.step);
  const word = colorOf(s.step);
  const picked = s.outcome === 'correct' || s.outcome === 'revealed';
  const label =
    phase === 0
      ? 'L’atelier de Ludo'
      : phase === 1
        ? `Couleur ${s.step} sur 4`
        : phase === 2
          ? `Jeu ${s.step - 4} sur 4`
          : 'L’atelier de Ludo';
  const speech =
    say && isColor(say)
      ? `${capital(say)} !`
      : phase === 0
        ? 'Bonjour !'
        : phase === 1
          ? 'À vous !'
          : phase === 2
            ? s.outcome === 'retry'
              ? 'Encore !'
              : s.outcome === 'revealed'
                ? 'Voilà !'
                : picked
                  ? 'Bravo !'
                  : 'À vous !'
            : 'Bravo !';
  const sub =
    phase === 0
      ? 'Découvrons les couleurs avec Ludo !'
      : phase === 1
        ? WORDS[word!].example
        : phase === 2
          ? s.outcome === 'retry'
            ? 'Regardons encore les pots de peinture.'
            : picked
              ? `C’est le pot ${word} !`
              : 'Montrez le bon pot de peinture.'
          : 'Quatre couleurs à peindre et à partager.';
  return (
    <section
      className={`stage phase-${phase} ${word ? `study-${word}` : ''}`}
      aria-label="Atelier de la classe"
      data-testid="stage"
      data-step={s.step}
    >
      <div className="stage-art">
        <img
          src={phase === 1 ? `/art/studio-${word}.webp` : '/art/studio.webp'}
          alt={
            phase === 1
              ? `Ludo présente son tableau. ${WORDS[word!].example}`
              : 'Ludo, le petit renard peintre, à côté de son chevalet.'
          }
          fetchPriority="high"
          draggable="false"
        />
      </div>
      <div className="scene-grain" aria-hidden="true" />
      <svg className="studio-glints" aria-hidden="true" viewBox="0 0 76 74">
        <path
          fill="#eeb551"
          d="M22 2c1 13 4 17 15 20-11 4-14 7-16 20-3-13-6-16-17-19C16 19 19 15 22 2Z"
        />
        <path
          fill="#f6cc79"
          d="M56 39c2 7 4 10 12 12-8 2-10 5-12 13-2-8-4-11-11-13 7-2 9-5 11-12Z"
        />
      </svg>
      <div className={`speech-bubble ${say ? 'speaking' : ''}`}>
        <span>{speech}</span>
        <i aria-hidden="true" />
      </div>
      <div className="stage-copy" key={s.step}>
        <div className="stage-label">
          {phase === 2 ? <Brush /> : phase === 3 ? <Sparkles /> : <Palette />}
          <span>{label}</span>
        </div>
        <h1
          aria-live="polite"
          className={phase === 0 ? 'intro-title' : phase === 1 ? 'word-title' : 'activity-title'}
        >
          {phase === 0 ? (
            <>
              Les
              <br />
              <span className="underlined">
                couleurs
                <Underline />
              </span>
            </>
          ) : phase === 1 ? (
            <span className="underlined">
              {word}
              <Underline />
            </span>
          ) : phase === 2 ? (
            <>
              Où est
              <br />
              <span>le {word} ?</span>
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
          {sub}
        </p>
        <div className="stage-action">
          {phase === 0 ? (
            <button
              className="btn primary start-btn"
              data-remote
              disabled={!ready}
              onClick={() => send({ type: 'next' })}
            >
              Commencer <ArrowRight />
            </button>
          ) : phase === 3 ? (
            <button className="btn primary" disabled={!ready} onClick={restart}>
              <RotateCcw /> Recommencer
            </button>
          ) : phase === 2 && picked ? (
            <button
              className="btn primary"
              disabled={!ready}
              data-remote
              onClick={() => send({ type: 'next' })}
            >
              <Check /> Continuer <ArrowRight />
            </button>
          ) : (
            <button
              className="btn primary"
              data-remote
              disabled={!ready || s.muted || s.volume === 0}
              onClick={() => send({ type: 'pronounce' })}
            >
              {say ? <AudioLines /> : <Volume2 />}
              {phase === 2 ? 'Écouter la question' : 'Écouter'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
