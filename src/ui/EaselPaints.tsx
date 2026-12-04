import { useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { pigments, type Hue } from '../../shared/pigments';
import './easel-paints.css';

// A palette leaf controls only the presentation on small screens. Neither
// opening a leaf nor selecting an ink issues a paint/clear command.
export function EaselPaints({
  current,
  ready,
  choose,
  phone = false,
}: {
  current: Hue | null;
  ready: boolean;
  choose: (h: Hue) => void;
  phone?: boolean;
}) {
  const shade = current !== null && pigments.findIndex((p) => p.id === current) >= 12;
  const [bank, setBank] = useState({ current, shade });
  if (bank.current !== current) setBank({ current, shade });
  return (
    <div className="easel-paints" data-bank={bank.shade ? 'shades' : 'base'}>
      <div className="easel-bank-switch" aria-label="Rangée de peinture">
        {['Couleurs', 'Nuances'].map((label, i) => (
          <button
            type="button"
            key={label}
            data-remote
            aria-pressed={bank.shade === !!i}
            onClick={() => setBank({ current, shade: !!i })}
          >
            {label}
          </button>
        ))}
      </div>
      {[pigments.slice(0, 12), pigments.slice(12)].map((group, i) => (
        <section
          key={i}
          className={`easel-bank ${i ? 'shades' : 'base'}`}
          aria-label={i ? 'Les cinq nuances' : 'Les douze couleurs'}
        >
          <h2>
            <span>{i ? 'Les nuances' : 'Les couleurs'}</span>
            <i aria-hidden="true" />
            {i ? '05' : '12'}
          </h2>
          <div className="paint-wells">
            {group.map((p) => (
              <button
                key={p.id}
                type="button"
                data-easel-ink={p.id}
                data-remote={!phone || undefined}
                disabled={!ready}
                aria-label={phone ? p.word : `Peinture : ${p.word}`}
                aria-pressed={p.id === current}
                onClick={() => choose(p.id)}
                style={{ '--well': p.hex } as CSSProperties}
              >
                <i className="paint-daub" aria-hidden="true" />
                <span>{p.word}</span>
                {p.id === current && <Check className="paint-tick" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
