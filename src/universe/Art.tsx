import { useEffect, useState } from 'react';
import type { Animal } from '../../shared/animals';
export function Picture({
  id,
  label,
  className = '',
}: {
  id: string;
  label?: string;
  className?: string;
}) {
  const [unavailable, setUnavailable] = useState<string>();
  if (label && unavailable === id)
    return (
      <span className="art-unavailable" role="img" aria-label={label}>
        {label}
      </span>
    );
  return (
    <svg
      className={`atlas-picture ${className}`}
      viewBox="0 0 160 128"
      preserveAspectRatio="xMidYMid meet"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
      focusable="false"
    >
      <use
        href={`/atlas/pictures.svg#${id}`}
        onError={label ? () => setUnavailable(id) : undefined}
      />
    </svg>
  );
}
export function AnimalPicture({ animal, choice = false }: { animal: Animal; choice?: boolean }) {
  const [failed, setFailed] = useState<string>();
  return failed === animal.image ? (
    <span className="art-unavailable" role="img" aria-label={animal.alt}>
      {choice ? animal.word : 'Illustration indisponible.'}
    </span>
  ) : (
    <img
      className="animal-picture"
      src={animal.image}
      alt={animal.alt}
      width={160}
      height={128}
      draggable={false}
      onError={() => setFailed(animal.image)}
    />
  );
}
export type Pose = 'welcome' | 'point' | 'think' | 'cheer' | 'kind' | 'bow';
export function Ludo({ pose, speaking = false }: { pose: Pose; speaking?: boolean }) {
  const [shown, setShown] = useState<Pose>('welcome');
  useEffect(() => {
    let active = true;
    const next = new Image();
    next.src = `/atlas/ludo-${pose}.webp`;
    void next.decode().then(
      () => {
        if (active) setShown(pose);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [pose]);
  return (
    <div className="atlas-ludo" data-pose={shown} data-talking={speaking}>
      <img
        key={shown}
        src={`/atlas/ludo-${shown}.webp`}
        alt="Ludo, le renard peintre"
        draggable="false"
      />
      {speaking && (
        <span className="atlas-speaking" role="status">
          <i />
          <i />
          <i /> Ludo parle
        </span>
      )}
    </div>
  );
}
export function Quantity({ n }: { n: number }) {
  return (
    <div
      className="count-orchard"
      role="img"
      aria-label={`${n} ${n === 1 ? 'pomme' : 'pommes'}`}
      data-count={n}
    >
      {Array.from({ length: n }, (_, i) => (
        <Picture key={i} id="pomme" />
      ))}
    </div>
  );
}
