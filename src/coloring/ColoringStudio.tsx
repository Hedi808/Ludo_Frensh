import { useRef, useState, useEffect, type RefObject } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Brush,
  Eraser,
  PaintBucket,
  Undo2,
  Redo2,
  Trash2,
  Palette,
  Check,
  BookOpen,
} from 'lucide-react';
import type { Lesson, Command } from '../../shared/lesson';
import { paintBox } from '../../shared/pigments';
import { templateIds, templates } from '../../shared/templates';
import { widths, type Tool, type DeskCommand } from '../../shared/paper';
import { Swatches, Chip } from './Swatches';
import { PaperSurface, TemplateMini, type PaperPort } from './PaperSurface';
import { usePaper } from './usePaper';
const kit = [
  ['fill', 'Remplir', PaintBucket],
  ['brush', 'Pinceau', Brush],
  ['eraser', 'Gomme', Eraser],
] as const;
export function ColoringStudio({
  s,
  send,
  ready,
  blocked,
  low,
  port,
  party,
}: {
  s: Lesson;
  send: (c: Command, ack?: (accepted: boolean) => void) => void;
  ready: boolean;
  blocked: boolean;
  low: boolean;
  port: RefObject<PaperPort | null>;
  party: number;
}) {
  // Stamp the very next mark with the chosen pigment even if a rapid tap
  // beats the room echo. Retire each override only after its ordered ack.
  const [pending, setPending] = useState<DeskCommand[]>([]);
  const choose = (cmd: DeskCommand) => {
    setPending((list) => [...list.filter((x) => x.type !== cmd.type), cmd]);
    send(cmd, () => setPending((list) => list.filter((x) => x !== cmd)));
  };
  useEffect(() => {
    if (!ready) setPending([]);
  }, [ready]);
  const d = pending.reduce(
      (desk, cmd) =>
        cmd.type === 'inkColor'
          ? { ...desk, color: cmd.color }
          : cmd.type === 'inkTool'
            ? { ...desk, tool: cmd.tool }
            : cmd.type === 'inkSize'
              ? { ...desk, size: cmd.size }
              : { ...desk, template: cmd.template },
      s.desk,
    ),
    id = d.template,
    t = templates[id],
    index = templateIds.indexOf(id),
    p = paintBox[d.color];
  const { page, edit, note, load } = usePaper(id, ready);
  const [confirm, setConfirm] = useState(false),
    [gallery, setGallery] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null),
    clear = useRef<HTMLButtonElement>(null);
  const dismiss = () => {
    setConfirm(false);
    clear.current?.focus();
  };
  useEffect(() => {
    if (confirm) cancel.current?.focus();
  }, [confirm]);
  const busy = !page || !ready || blocked || confirm || gallery;
  const pickTool = (tool: Tool) => choose({ type: 'inkTool', tool });
  return (
    <main className="creative" aria-label="Cahier de coloriage">
      <header className="creative-heading">
        <div>
          <BookOpen />
          <h1>Cahier de coloriage</h1>
        </div>
        <button data-remote onClick={() => send({ type: 'colorPage', page: 'nuancier' })}>
          <Palette /> Nuancier
        </button>
      </header>
      <div className="creative-workbench">
        <aside className="creative-kit" aria-label="Outils de coloriage">
          <div className="kit-ludo">
            <img src={`/atlas/ludo-${party ? 'cheer' : 'point'}.webp`} alt="Ludo" />
            <span key={d.color}>
              <Chip p={p} /> {p.word}
            </span>
          </div>
          <Swatches
            selected={d.color}
            pick={(v) => choose({ type: 'inkColor', color: v.id })}
            disabled={busy}
          />
          <div className="tool-rack" aria-label="Outil">
            {kit.map(([v, label, Icon]) => (
              <button
                key={v}
                data-remote
                disabled={busy}
                aria-pressed={d.tool === v}
                onClick={() => pickTool(v)}
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>
          <fieldset className="size-rack" disabled={busy}>
            <legend>Épaisseur</legend>
            {widths.map((w, i) => (
              <button
                key={w}
                data-remote
                aria-label={['Trait fin', 'Trait moyen', 'Trait large'][i]}
                aria-pressed={d.size === w}
                onClick={() => choose({ type: 'inkSize', size: w })}
              >
                <i style={{ width: 8 + i * 6, height: 8 + i * 6 }} />
                {['Fin', 'Moyen', 'Large'][i]}
              </button>
            ))}
          </fieldset>
        </aside>
        <section className="creative-book">
          <header className="paper-caption">
            <button
              data-remote
              disabled={busy}
              aria-label="Modèle précédent"
              onClick={() =>
                choose({
                  type: 'inkTemplate',
                  template: templateIds[(index + templateIds.length - 1) % templateIds.length],
                })
              }
            >
              <ArrowLeft />
            </button>
            <button
              data-remote
              disabled={!ready || confirm}
              aria-expanded={gallery}
              onClick={() => setGallery(!gallery)}
            >
              <strong>{t.name}</strong>
              <small>
                Modèles · {index + 1} / {templateIds.length}
              </small>
            </button>
            <button
              data-remote
              disabled={busy}
              aria-label="Modèle suivant"
              onClick={() =>
                choose({
                  type: 'inkTemplate',
                  template: templateIds[(index + 1) % templateIds.length],
                })
              }
            >
              <ArrowRight />
            </button>
          </header>
          <div className="paper-mat">
            {gallery ? (
              <div className="template-picker" aria-label="Choisir un modèle">
                {templateIds.map((k) => (
                  <button
                    key={k}
                    data-remote
                    aria-pressed={id === k}
                    onClick={() => {
                      choose({ type: 'inkTemplate', template: k });
                      setGallery(false);
                    }}
                  >
                    <TemplateMini id={k} />
                    {templates[k].name}
                  </button>
                ))}
              </div>
            ) : (
              <PaperSurface
                key={id}
                desk={d}
                page={page}
                edit={edit}
                enabled={!busy}
                low={low}
                port={port}
              />
            )}
            {confirm && (
              <div
                className="paper-confirm"
                role="alertdialog"
                aria-label="Effacer cette page ?"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    dismiss();
                  }
                }}
              >
                <strong>Effacer cette page ?</strong>
                <p>Le modèle restera dans le cahier.</p>
                <div>
                  <button data-remote ref={cancel} onClick={dismiss}>
                    Annuler
                  </button>
                  <button
                    data-remote
                    onClick={() => {
                      edit({ kind: 'clear' });
                      dismiss();
                    }}
                  >
                    Oui, effacer
                  </button>
                </div>
              </div>
            )}
          </div>
          <footer className="journal-tools">
            <button
              data-remote
              disabled={busy || !page?.cursor}
              onClick={() => edit({ kind: 'undo' })}
            >
              <Undo2 /> Annuler le geste
            </button>
            <button
              data-remote
              disabled={busy || !page || page.cursor >= page.marks.length}
              onClick={() => edit({ kind: 'redo' })}
            >
              <Redo2 /> Rétablir
            </button>
            <button
              ref={clear}
              data-remote
              disabled={busy || !page?.cursor}
              onClick={() => setConfirm(true)}
            >
              <Trash2 /> Effacer
            </button>
          </footer>
        </section>
      </div>
      <div className="paper-foot">
        <span role="status">
          {note ||
            (!page
              ? 'Ouverture de la page…'
              : d.tool === 'fill'
                ? 'Choisis une couleur, puis touche une zone.'
                : d.tool === 'eraser'
                  ? 'Passe la gomme sur les traits.'
                  : 'Glisse le pinceau sur la feuille.')}
        </span>
        {!page && note ? (
          <button data-remote onClick={load}>
            Réessayer
          </button>
        ) : (
          <button data-remote disabled={busy} onClick={() => send({ type: 'celebrate' })}>
            <Check /> Mon dessin est prêt
          </button>
        )}
      </div>
    </main>
  );
}
