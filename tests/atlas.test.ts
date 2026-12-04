import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { subjects, subjectIds, bodyGroups, type Subject } from '../shared/subjects.ts';
import {
  applyCommand,
  initialLesson,
  isCommand,
  type Lesson,
  type Command,
} from '../shared/lesson.ts';
import {
  availableDrills,
  newBook,
  question,
  bookLine,
  bookVoice,
  type BookState,
} from '../shared/book.ts';
const send = (s: Lesson, c: Command, t = 17000) => applyCommand(s, c, t).state;
const entry = (id: Subject) => send(initialLesson(), { type: 'openSubject', subject: id }, 0);
test('the nine portals open from Accueil; entering and leaving preserves the classroom mix and clears subject-specific work', () => {
  const home = send(initialLesson(), { type: 'volume', value: 0.35 });
  assert.equal(home.subject, 'accueil');
  assert.equal(send(home, { type: 'next' }), home);
  assert.equal(subjectIds.length, 9);
  for (const id of subjectIds) {
    const s = send(home, { type: 'openSubject', subject: id });
    assert.equal(s.subject, id);
    assert.equal(s.volume, 0.35);
    assert.equal(send(s, { type: 'openSubject', subject: 'fruits' }), s);
    const back = send(s, { type: 'home' });
    assert.equal(back.subject, 'accueil');
    assert.equal(back.stroke, null);
    assert.equal(back.spotlight, false);
    assert.equal(back.volume, 0.35);
  }
  for (const c of [
    { type: 'openSubject', subject: 'other' },
    { type: 'bookPick', item: 27, turn: 0, subject: 'corps' },
    { type: 'bookMode', mode: 'paint' },
  ])
    assert.equal(isCommand(c), false);
});
test('French teaching lists, articles and calendar neighbours match the intended curriculum', () => {
  assert.equal(subjects.alphabet.entries.map((e) => e.word).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  for (const [id, list] of Object.entries({
    nombres: 'un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix',
    animaux:
      'le chat|le chien|la vache|le cheval|le mouton|le lion|l’éléphant|le lapin|l’oiseau|le poisson',
    formes: 'le cercle|le carré|le triangle|le rectangle|l’étoile|le cœur',
    fruits: 'la pomme|la banane|l’orange|la fraise|le raisin|la poire|le citron|la pastèque',
    jours: 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche',
    saisons: 'le printemps|l’été|l’automne|l’hiver',
    corps:
      'la tête|les cheveux|les yeux|le nez|la bouche|les oreilles|le cou|les épaules|les bras|les mains|les doigts|le ventre|le dos|les jambes|les genoux|les pieds|les orteils',
  }))
    assert.deepEqual(
      subjects[id as Subject].entries.map((e) => e.word),
      list.split('|'),
    );
  const b = { ...newBook(), phase: 'practice' as const };
  assert.equal(question('jours', { ...b, round: 2 }).prompt, 'Quel jour vient après mardi ?');
  assert.equal(question('jours', { ...b, round: 3 }).prompt, 'Quel jour vient avant vendredi ?');
  assert.deepEqual(
    bodyGroups.flat().sort((a, b) => a - b),
    Array.from({ length: 17 }, (_, i) => i),
  );
});
for (const id of subjectIds) {
  if (id === 'couleurs') continue;
  test(`${id}: discovery covers the whole book, both exercises accept only a current choice, no answer advances a page`, () => {
    const initial = entry(id),
      words = subjects[id].entries;
    let s = send(initial, { type: 'next' });
    for (let n = 0; n < words.length; n++) {
      assert.equal(s.book.phase, 'discover');
      assert.equal(s.book.index, n);
      s = send(s, { type: 'next' });
    }
    assert.equal(s.book.phase, 'practice');
    for (const drill of ['find', 'match'] as const) {
      s = send(s, { type: 'bookMode', mode: drill });
      const answered = new Set();
      for (let round = 0; round < words.length; round++) {
        const q = question(id, s.book);
        assert.equal(new Set(q.choices).size, q.choices.length);
        assert.ok(q.choices.length >= 2 && q.choices.length <= 4 && q.choices.includes(q.target));
        answered.add(q.target);
        const pick = (item: number): Command => ({
          type: 'bookPick',
          item,
          subject: id,
          turn: s.book.turn,
        });
        const bad = pick(q.choices.find((x) => x !== q.target)!);
        s = send(s, bad);
        assert.equal(s.book.result, 'retry');
        assert.equal(send(s, bad), s);
        s = send(s, pick(q.target));
        assert.equal(s.book.result, 'correct');
        assert.equal(s.book.round, round);
        assert.equal(s.book.phase, 'practice');
        s = send(s, { type: 'next' });
      }
      assert.equal(answered.size, words.length);
      assert.equal(s.book.phase, 'finish');
    }
    s = send(s, { type: 'restart' });
    assert.equal(s.subject, id);
    assert.equal(s.book.phase, 'intro');
    assert.equal(s.book.index, 0);
  });
}
test('day and number ordering keep an authoritative prefix across retries, duplicate choices and restart', () => {
  for (const id of ['jours', 'nombres'] as const) {
    let s = send(entry(id), { type: 'bookMode', mode: 'order' });
    for (let i = 0; i < subjects[id].entries.length; i++) {
      const q = question(id, s.book);
      assert.equal(q.target, i);
      const command: Command = { type: 'bookPick', subject: id, item: i, turn: s.book.turn };
      if (q.choices.length > 1) {
        const wrong = send(s, { ...command, item: q.choices.find((n) => n !== i)! });
        assert.equal(wrong.book.ordered, i);
        assert.equal(wrong.book.result, 'retry');
      }
      s = send(s, command);
      assert.equal(s.book.ordered, i + 1);
      assert.equal(send(s, command), s);
    }
    assert.equal(s.book.result, 'correct');
    assert.equal(s.book.phase, 'practice');
    assert.equal(send(s, { type: 'next' }).book.phase, 'finish');
  }
});
test('random letters differ from the current letter, diagram picks do not cross subject visits, legacy pots cannot change a book', () => {
  let s = send(entry('alphabet'), { type: 'next' });
  for (let t = 0; t < 50; t++) {
    const n = send(s, { type: 'bookRandom' }, t);
    assert.notEqual(n.book.index, s.book.index);
    assert.ok(n.book.index >= 0 && n.book.index < 26);
    s = n;
  }
  const b = send(entry('corps'), { type: 'next' }),
    old: Command = { type: 'bookPick', subject: 'corps', turn: b.book.turn, item: 12 };
  assert.equal(send(b, old).book.index, 12);
  const again = send(send(send(b, { type: 'home' }), { type: 'openSubject', subject: 'corps' }), {
    type: 'next',
  });
  assert.equal(send(again, old), again);
  assert.equal(send(again, { type: 'applyPaint' }), again);
  assert.equal(send(again, { type: 'swatch', color: 'rouge' }), again);
});
test('all vocabulary, pictures, portal symbols, prompts and replay keys resolve to local assets with matching French transcripts', () => {
  const svg = readFileSync('public/atlas/pictures.svg', 'utf8');
  const catalog: Record<string, { text: string; path: string }> = JSON.parse(
    readFileSync('src/lib/atlasNarration.json', 'utf8'),
  );
  for (const id of subjectIds) {
    assert.ok(svg.includes(`id="${id}"`));
    if (id === 'couleurs') continue;
    for (const [i, e] of subjects[id].entries.entries()) {
      if (id !== 'corps')
        for (const k of [e.art, e.object].filter(Boolean))
          assert.ok(svg.includes(`id="${k}"`), String(k));
      for (const phase of ['intro', 'discover', 'practice', 'finish'] as const)
        for (const drill of availableDrills(id)) {
          const b: BookState = { ...newBook(), phase, drill, index: i, round: i, ordered: i };
          const clip: { text: string; path: string } = catalog[bookVoice(id, b)];
          assert.equal(clip.text, bookLine(id, b));
          assert.ok(existsSync('public' + clip.path));
        }
    }
  }
});
