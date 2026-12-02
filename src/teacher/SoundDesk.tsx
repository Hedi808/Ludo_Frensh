import { Leaf, SlidersHorizontal, ChevronDown, Music2, SkipForward } from 'lucide-react';
import type { Command, Lesson } from '../../shared/lesson';
import { BUSES, type Bus } from '../../shared/studioMix';
const names: Record<Bus, string> = {
  narration: 'Voix de Ludo',
  effects: 'Gestes et pinceau',
  ambience: 'Souffle de l’atelier',
  music: 'Boîte à musique',
};
/** This control edits the room snapshot; the phone never constructs an audio graph. */
export function SoundDesk({
  s,
  live,
  send,
}: {
  s: Lesson;
  live: boolean;
  send: (c: Command) => void;
}) {
  return (
    <div className="sound-desk">
      <div className="desk-transport">
        <button
          className="tool-button"
          aria-pressed={s.calm}
          disabled={!live}
          onClick={() => send({ type: 'calm', value: !s.calm })}
        >
          <Leaf />
          Mode calme
        </button>
        <button className="tool-button" disabled={!live} onClick={() => send({ type: 'skip' })}>
          <SkipForward />
          Passer le geste
        </button>
      </div>
      <details>
        <summary>
          <SlidersHorizontal />
          Réglages du son
          <ChevronDown />
        </summary>
        <div className="desk-inside">
          {s.calm && <p>Mode calme : seule la voix reste audible.</p>}
          {BUSES.map((bus) => (
            <label key={bus} className="desk-fader">
              <span>
                {names[bus]} <output>{Math.round(s.mix[bus] * 100)} %</output>
              </span>
              <input
                type="range"
                aria-label={names[bus]}
                min="0"
                max="100"
                step="5"
                value={Math.round(s.mix[bus] * 100)}
                disabled={!live}
                onChange={(e) => send({ type: 'mix', bus, value: Number(e.target.value) / 100 })}
              />
            </label>
          ))}
          <button
            type="button"
            className="tool-button music-switch"
            aria-pressed={s.musicOn}
            disabled={!live}
            onClick={() => send({ type: 'music', value: !s.musicOn })}
          >
            <Music2 />
            {s.musicOn ? 'Désactiver la musique' : 'Activer la musique'}
          </button>
        </div>
      </details>
    </div>
  );
}
