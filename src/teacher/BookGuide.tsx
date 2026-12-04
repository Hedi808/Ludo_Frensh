import { subjectIds, subjects } from '../../shared/subjects';
import { availableDrills, drillLabel, question } from '../../shared/book';
import type { Command, Lesson } from '../../shared/lesson';
export function BookGuide({
  s,
  send,
  live,
}: {
  s: Lesson;
  send: (c: Command) => void;
  live: boolean;
}) {
  const id = s.subject,
    b = s.book;
  if (id === 'accueil')
    return (
      <section className="remote-answers">
        <h3>Choisir un sujet</h3>
        <div>
          {subjectIds.map((k) => (
            <button
              className="tool-button"
              key={k}
              disabled={!live}
              onClick={() => send({ type: 'openSubject', subject: k })}
            >
              {subjects[k].title}
            </button>
          ))}
        </div>
      </section>
    );
  if (id === 'couleurs' && s.colorPage === 'cahier')
    return (
      <section className="teacher-cue">
        <h2>Cahier de coloriage</h2>
        <p>
          Utilisez le pavé pour choisir un modèle, une couleur et un outil. Chaque modèle garde sa
          page dans cette classe.
        </p>
        <button
          className="tool-button"
          disabled={!live}
          onClick={() => send({ type: 'colorPage', page: 'nuancier' })}
        >
          Revenir au nuancier
        </button>
      </section>
    );
  const ch = subjects[id],
    q = question(id, b);
  return (
    <>
      {id === 'couleurs' && (
        <div className="tool-grid">
          {(['cahier', 'chevalet'] as const).map((page) => (
            <button
              key={page}
              disabled={!live}
              className="tool-button"
              onClick={() => send({ type: 'colorPage', page })}
            >
              {page === 'cahier' ? 'Cahier de coloriage' : 'Chevalet de Ludo'}
            </button>
          ))}
        </div>
      )}
      <section className="teacher-cue">
        <h2>
          {b.phase === 'intro'
            ? ch.title
            : b.phase === 'finish'
              ? 'Bravo !'
              : b.phase === 'discover'
                ? ch.entries[b.index].word
                : q.prompt}
        </h2>
        <p>
          {b.phase === 'practice'
            ? 'Laissez la classe proposer une réponse, puis sélectionnez-la.'
            : b.phase === 'discover'
              ? ch.entries[b.index].detail
              : ch.intro}
        </p>
      </section>
      <div className="remote-toolbox">
        <div className="tool-grid">
          <button
            className="tool-button"
            disabled={!live}
            onClick={() => send({ type: 'bookMode', mode: 'discover' })}
          >
            Découvrir
          </button>
          {availableDrills(id).map((d) => (
            <button
              className="tool-button"
              key={d}
              disabled={!live}
              onClick={() => send({ type: 'bookMode', mode: d })}
            >
              {drillLabel(id, d)}
            </button>
          ))}
        </div>
      </div>
      {b.phase === 'practice' && (
        <section className="remote-answers">
          <h3>Réponse de la classe</h3>
          <div>
            {q.choices.map((i) => (
              <button
                className="tool-button"
                disabled={!live || b.result === 'correct'}
                key={i}
                onClick={() => send({ type: 'bookPick', subject: id, turn: b.turn, item: i })}
              >
                {q.visual === 'paintObjects' ? ch.entries[i].object : ch.entries[i].word}
              </button>
            ))}
          </div>
          <p role="status">
            {b.result === 'correct'
              ? 'Bien trouvé !'
              : b.result === 'retry'
                ? 'Invitez la classe à essayer encore.'
                : ''}
          </p>
        </section>
      )}
    </>
  );
}
