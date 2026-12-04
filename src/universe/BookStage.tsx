import { ArrowLeft, ArrowRight, Check, Shuffle, Volume2, BookOpen } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Command, Lesson, Voice } from '../../shared/lesson';
import {
  availableDrills,
  drillLabel,
  question,
  roundCount,
  type Drill,
  type QuestionSample,
} from '../../shared/book';
import { subjects, type Book } from '../../shared/subjects';
import { BodyMap, BodyCover } from './BodyMap';
import { Ludo, Picture, Quantity, AnimalPicture, type Pose } from './Art';
import { Chip, Specimen, Swatches, ColorDoors, PaintSwipe } from '../coloring/Swatches';

function QuestionArt({ sample }: { sample: QuestionSample }) {
  switch (sample.kind) {
    case 'paintObject':
      return <Specimen p={sample.pigment} />;
    case 'paintChip':
      return <PaintSwipe className="match-chip" p={sample.pigment} />;
    case 'quantity':
      return <Quantity n={sample.count} />;
    case 'body':
      return <BodyMap index={sample.index} />;
    case 'letter':
      return <strong>{sample.uppercase}</strong>;
    case 'animal':
      return <AnimalPicture key={sample.animal.id} animal={sample.animal} />;
    case 'picture':
      return <Picture id={sample.art} label={sample.label} />;
  }
}

export function BookStage({
  id,
  s,
  send,
  ready,
  say,
  party,
}: {
  id: Book;
  s: Lesson;
  send: (c: Command) => void;
  ready: boolean;
  say: Voice | null;
  party: number;
}) {
  const b = s.book,
    ch = subjects[id],
    e = ch.entries[b.index],
    practice = b.phase === 'practice',
    discover = b.phase === 'discover',
    intro = b.phase === 'intro',
    finish = b.phase === 'finish',
    q = question(id, b);
  const locked = !ready || b.result === 'correct';
  const letter = id === 'alphabet' ? subjects.alphabet.entries[b.index] : null;
  const pick = (i: number) => send({ type: 'bookPick', subject: id, turn: b.turn, item: i });
  const mode = (m: Drill | 'discover' | 'finish') => send({ type: 'bookMode', mode: m });
  const pose: Pose = finish
    ? 'bow'
    : intro
      ? 'welcome'
      : party
        ? 'cheer'
        : b.result === 'retry'
          ? 'kind'
          : practice
            ? 'think'
            : 'point';
  const name = (i: number) => ch.entries[i].word;
  const choices = () => (
    <div className="answer-tray">
      {q.choices.map((i) => (
        <button
          data-remote
          key={i}
          data-answer={i}
          className="atlas-answer"
          disabled={locked}
          aria-label={q.visual === 'paintObjects' ? subjects.couleurs.entries[i].object : name(i)}
          aria-pressed={b.choice === i}
          onClick={() => pick(i)}
        >
          {q.visual === 'swatches' ? (
            <span className="swatch-answer">
              <Chip p={subjects.couleurs.entries[i]} />
              {name(i)}
            </span>
          ) : q.visual === 'paintObjects' ? (
            <Specimen p={subjects.couleurs.entries[i]} />
          ) : q.visual === 'pictures' ? (
            id === 'animaux' ? (
              <AnimalPicture animal={subjects.animaux.entries[i]} choice />
            ) : (
              <Picture id={ch.entries[i].art} label={name(i)} />
            )
          ) : q.visual === 'quantity' ? (
            <Quantity n={i + 1} />
          ) : q.visual === 'letters' || q.visual === 'lower' ? (
            <strong>
              {q.visual === 'lower' ? subjects.alphabet.entries[i].lowercase : name(i)}
            </strong>
          ) : q.visual === 'numbers' ? (
            <strong>{i + 1}</strong>
          ) : (
            name(i)
          )}
          {b.result === 'correct' && b.choice === i && <Check className="answer-seal" />}
        </button>
      ))}
    </div>
  );
  const pageNumber = discover
    ? `${b.index + 1} / ${ch.entries.length}`
    : practice
      ? b.drill === 'order'
        ? `${b.ordered} / ${ch.entries.length}`
        : `${b.round + 1} / ${roundCount(id, b.drill)}`
      : '';
  return (
    <main
      className="atlas-lesson"
      data-subject={id}
      data-phase={b.phase}
      data-result={b.result}
      style={{ '--wash': ch.tint } as CSSProperties}
    >
      <section className="atlas-spread">
        <div className="atlas-copy">
          <div className="book-folio">
            <BookOpen />
            {ch.title}
            {pageNumber && <span>{pageNumber}</span>}
          </div>
          <h1
            className={
              discover && (id === 'alphabet' || id === 'nombres') ? 'large-glyph' : undefined
            }
          >
            {intro ? (
              ch.title
            ) : finish ? (
              'Bravo à toute la classe !'
            ) : practice ? (
              q.prompt
            ) : letter ? (
              <span className="letter-pair">
                {letter.uppercase} {letter.lowercase}
              </span>
            ) : id === 'nombres' ? (
              `${b.index + 1} · ${e.word}`
            ) : (
              e.word
            )}
          </h1>
          {id === 'couleurs' && discover && (
            <PaintSwipe className="study-swipe" p={subjects.couleurs.entries[b.index]} />
          )}
          <p className="book-sentence" role="status">
            {intro
              ? ch.intro
              : finish
                ? 'Tu peux retrouver ces mots dans notre imagier. À bientôt !'
                : discover
                  ? e.detail
                  : b.result === 'correct'
                    ? 'Bien trouvé !'
                    : b.result === 'retry'
                      ? 'Regardons encore. Tu peux essayer une autre réponse.'
                      : b.drill === 'order' && b.ordered
                        ? `Oui, ${name(b.ordered - 1)} ! Continuons la suite.`
                        : 'Regarde, puis choisis ta réponse.'}
          </p>
          <button
            className="atlas-listen"
            data-remote
            disabled={!ready || s.muted || !s.volume || !s.mix.narration}
            onClick={() => send({ type: 'pronounce' })}
          >
            <Volume2 />
            {practice ? 'Réécouter la question' : 'Écouter Ludo'}
          </button>
          <Ludo
            key={id === 'couleurs' && discover ? b.turn : undefined}
            pose={id === 'couleurs' && discover && say ? 'cheer' : pose}
            speaking={!!say}
          />
          {id === 'couleurs' && <ColorDoors send={send} ready={ready} />}
        </div>
        <section
          className="atlas-page"
          data-quiz-layout={
            practice && q.visual !== 'body'
              ? q.sample
                ? 'illustrated'
                : b.drill === 'order'
                  ? 'sequence'
                  : 'choices'
              : undefined
          }
          aria-label="Planche illustrée"
          key={`${id}-${b.phase}-${b.drill}`}
        >
          {intro || finish ? (
            <>
              {id === 'corps' ? (
                <BodyCover pick={intro ? pick : undefined} disabled={!ready} />
              ) : (
                <Picture id={id} className="cover-art" />
              )}
              <p>{id === 'corps' ? 'Camille, de face' : ch.title}</p>
            </>
          ) : discover ? (
            id === 'couleurs' ? (
              <div className="pigment-study">
                <div className="pigment-specimen">
                  <Specimen p={subjects.couleurs.entries[b.index]} />
                  <span>{subjects.couleurs.entries[b.index].object}</span>
                </div>
                <Swatches
                  selected={subjects.couleurs.entries[b.index].id}
                  pick={(p) => pick(subjects.couleurs.entries.indexOf(p))}
                  disabled={!ready}
                />
              </div>
            ) : id === 'corps' ? (
              <BodyMap index={b.index} pick={pick} disabled={!ready} />
            ) : id === 'jours' ? (
              <div className="week-calendar">
                <h2>Ma semaine</h2>
                <div>
                  {ch.entries.map((d, i) => (
                    <button
                      data-remote
                      key={d.word}
                      aria-pressed={i === b.index}
                      disabled={!ready}
                      onClick={() => pick(i)}
                    >
                      <small>{i + 1}</small>
                      {d.word}
                    </button>
                  ))}
                </div>
              </div>
            ) : id === 'nombres' ? (
              <Quantity n={b.index + 1} />
            ) : (
              <button
                className="discovery-object"
                data-remote
                aria-label={`Réécouter : ${e.word}`}
                disabled={!ready}
                onClick={() => send({ type: 'pronounce' })}
              >
                {id === 'animaux' ? (
                  <AnimalPicture key={e.art} animal={subjects.animaux.entries[b.index]} />
                ) : (
                  <Picture
                    key={e.art}
                    id={letter?.exampleImage ?? e.art}
                    label={letter?.exampleWord ?? e.word}
                  />
                )}
              </button>
            )
          ) : q.visual === 'body' ? (
            <BodyMap
              index={q.target}
              options={q.choices}
              quiz
              marked={b.result === 'correct'}
              pick={pick}
              disabled={locked}
            />
          ) : (
            <>
              {q.sample && (
                <div className="question-sample">
                  <QuestionArt sample={q.sample} />
                </div>
              )}
              {b.drill === 'order' && (
                <ol className="order-strip" aria-label="Notre suite">
                  {ch.entries.map((entry, i) => (
                    <li key={entry.word} data-filled={i < b.ordered}>
                      {i < b.ordered ? (id === 'jours' ? entry.word : i + 1) : '·'}
                    </li>
                  ))}
                </ol>
              )}
              {b.drill !== 'order' || b.result !== 'correct' ? (
                choices()
              ) : (
                <div className="order-complete">
                  <Check /> La suite est complète !
                </div>
              )}
            </>
          )}
        </section>
      </section>
      <nav className="book-controls" aria-label="Activités de la leçon">
        <button
          data-remote
          disabled={!ready || intro}
          aria-label="Précédent"
          onClick={() => send({ type: 'previous' })}
        >
          <ArrowLeft />
        </button>
        {(discover || practice) && (
          <div className="drill-tabs">
            <button
              data-remote
              aria-pressed={discover}
              disabled={!ready}
              onClick={() => mode('discover')}
            >
              Découvrir
            </button>
            {availableDrills(id).map((d) => (
              <button
                data-remote
                key={d}
                disabled={!ready}
                aria-pressed={practice && b.drill === d}
                onClick={() => mode(d)}
              >
                {drillLabel(id, d)}
              </button>
            ))}
          </div>
        )}
        {discover && id === 'alphabet' && (
          <button data-remote disabled={!ready} onClick={() => send({ type: 'bookRandom' })}>
            <Shuffle /> Au hasard
          </button>
        )}
        {practice && (
          <button data-remote disabled={!ready} onClick={() => mode('finish')}>
            Terminer
          </button>
        )}
        <button
          data-remote
          className="book-next"
          disabled={!ready}
          onClick={() => send({ type: finish ? 'restart' : 'next' })}
        >
          {intro ? 'Découvrir' : finish ? 'Recommencer' : 'Suivant'}
          <ArrowRight />
        </button>
      </nav>
    </main>
  );
}
