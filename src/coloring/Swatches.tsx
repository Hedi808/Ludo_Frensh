import { useState } from 'react';
import { Check, Brush, Palette } from 'lucide-react';
import { pigments, type Pigment, type Hue } from '../../shared/pigments';
import type { Command } from '../../shared/lesson';
export function Specimen({ p, label = p.object }: { p: Pigment; label?: string }) {
  return (
    <svg role="img" aria-label={label} className="pigment-plate" viewBox="0 0 160 128">
      <use href={`/atlas/pigments.svg#${p.id}`} />
    </svg>
  );
}
export function Chip({ p }: { p: Pigment }) {
  return <i className="ink-chip" style={{ backgroundColor: p.hex }} aria-hidden="true" />;
}
export function PaintSwipe({ p, className }: { p: Pigment; className: string }) {
  return (
    <svg className={className} viewBox="0 0 180 42" role="img" aria-label={`Échantillon ${p.word}`}>
      <path
        d="M8 10Q68 0 164 6L156 10L174 10L168 17L176 19L165 24L171 28L156 30Q79 40 10 35L17 31L4 30L13 24L3 22L12 17L5 16Z"
        fill={p.hex}
        stroke="#4e534d"
        strokeOpacity=".36"
      />
      <path
        d="M23 14Q72 9 125 11M38 29q48 -1 92 -6"
        fill="none"
        stroke="#fff"
        strokeOpacity=".43"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Swatches({
  selected,
  pick,
  disabled = false,
}: {
  selected: Hue;
  pick: (p: Pigment) => void;
  disabled?: boolean;
}) {
  const active = pigments.findIndex((p) => p.id === selected) >= 12;
  const [page, setPage] = useState({ selected, extra: active });
  if (page.selected !== selected) setPage({ selected, extra: active });
  return (
    <section className="ink-palette" aria-label="Palette de couleurs">
      <div className="ink-banks">
        {['Les 12 couleurs', 'Les nuances'].map((n, i) => (
          <button
            key={n}
            type="button"
            data-remote
            aria-pressed={page.extra === !!i}
            disabled={disabled}
            onClick={() => setPage({ selected, extra: !!i })}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="ink-swatches">
        {(page.extra ? pigments.slice(12) : pigments.slice(0, 12)).map((p) => (
          <button
            data-remote
            key={p.id}
            disabled={disabled}
            aria-label={`Choisir ${p.word}`}
            aria-pressed={selected === p.id}
            data-pigment={p.id}
            onClick={() => pick(p)}
          >
            <Chip p={p} />
            <span>{p.word}</span>
            {selected === p.id && <Check className="ink-check" />}
          </button>
        ))}
      </div>
    </section>
  );
}
export function ColorDoors({ send, ready }: { send: (c: Command) => void; ready: boolean }) {
  return (
    <div className="color-doors">
      <button
        data-remote
        disabled={!ready}
        onClick={() => send({ type: 'colorPage', page: 'cahier' })}
      >
        <Brush /> Cahier de coloriage
      </button>
      <button
        data-remote
        disabled={!ready}
        onClick={() => send({ type: 'colorPage', page: 'chevalet' })}
      >
        <Palette /> Chevalet de Ludo
      </button>
    </div>
  );
}
