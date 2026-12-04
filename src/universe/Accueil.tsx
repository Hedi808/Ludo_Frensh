import { useEffect, useRef, type CSSProperties } from 'react';
import { Volume2 } from 'lucide-react';
import { subjectIds, subjects, worlds } from '../../shared/subjects';
import type { Command } from '../../shared/lesson';
import { Ludo, Picture } from './Art';
export function Accueil({
  send,
  ready,
  speaking,
  quiet,
}: {
  send: (c: Command) => void;
  ready: boolean;
  speaking: boolean;
  quiet: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (quiet) return;
    let i = 0,
      anim: Animation | undefined;
    const objects = root.current!.querySelectorAll<SVGElement>('.portal-scene svg');
    const timer = setInterval(() => {
      if (document.hidden) return;
      const object = objects[i++ % objects.length];
      if (!object?.closest('button')?.matches(':hover,:focus-visible,[data-pad-hover]'))
        anim = object?.animate?.(
          [{ translate: '0 0' }, { translate: '0 -3px' }, { translate: '0 0' }],
          { duration: 760, easing: 'ease-in-out' },
        );
    }, 3300);
    return () => {
      clearInterval(timer);
      anim?.cancel();
    };
  }, [quiet]);
  return (
    <main ref={root} className="atlas-home" aria-label="Accueil">
      <div className="welcome-hill">
        <div className="welcome-copy">
          <h1>Bienvenue dans le monde de Ludo !</h1>
          <p>Choisis ce que tu veux apprendre aujourd’hui !</p>
          <button
            data-remote
            className="atlas-listen"
            disabled={!ready}
            onClick={() => send({ type: 'pronounce' })}
          >
            <Volume2 /> Écouter Ludo
          </button>
        </div>
        <Ludo pose="welcome" speaking={speaking} />
      </div>
      <div className="portal-shelves">
        {worlds.map((world, w) => (
          <section className="portal-shelf" key={world} aria-label={world}>
            <h2>{world}</h2>
            <div className="portal-row">
              {subjectIds.slice(w * 3, w * 3 + 3).map((id, i) => (
                <button
                  key={id}
                  data-remote
                  data-portal={id}
                  aria-label={subjects[id].title}
                  className="atlas-portal"
                  disabled={!ready}
                  style={
                    {
                      '--wash': subjects[id].tint,
                      '--lean': `${[-1.3, 1, 0.2][(w + i) % 3]}deg`,
                      '--delay': `${i * 70 + w * 100}ms`,
                    } as CSSProperties
                  }
                  onClick={() => send({ type: 'openSubject', subject: id })}
                >
                  <span className="portal-scene">
                    <Picture id={id} />
                  </span>
                  <span className="portal-name">{subjects[id].title}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
