import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyCommand, initialLesson } from '../shared/lesson.ts';
import { newBook, bookLine, bookVoice, question } from '../shared/book.ts';
import { subjects } from '../shared/subjects.ts';

test('each discovery turn and replay emits one letter cue; its recording and fallback script are the single French name', () => {
  const names =
    'a|bé|C|dé|e|F|gé|hache|i|ji|K|elle|emme|N|o|pé|Q|erre|esse|té|u|vé|double vé|ixe|i grec|zède'.split(
      '|',
    );
  const catalog = JSON.parse(readFileSync('src/lib/atlasNarration.json', 'utf8')) as Record<
    string,
    { text: string; path: string }
  >;
  let lesson = applyCommand(initialLesson(), { type: 'openSubject', subject: 'alphabet' }).state;
  for (const [i, name] of names.entries()) {
    const next = applyCommand(lesson, { type: 'next' });
    lesson = next.state;
    const l = subjects.alphabet.entries[i],
      key = bookVoice('alphabet', lesson.book);
    assert.equal(l.uppercase, String.fromCharCode(65 + i));
    assert.equal(l.lowercase, l.uppercase.toLowerCase());
    assert.deepEqual(next.cues, [{ kind: 'voice', clip: key }]);
    assert.deepEqual(applyCommand(lesson, { type: 'pronounce' }).cues, next.cues);
    assert.equal(l.spokenText, name);
    assert.equal(bookLine('alphabet', lesson.book), name);
    assert.equal(catalog[key].text, name);
    assert.ok(readFileSync('public' + catalog[key].path).length > 1000);
    assert.ok(l.detail.includes(l.exampleWord));
  }
});

test('ten local portraits contain the matching original drawing, with the correct French article, name and unique path', () => {
  const expected = Object.entries({
    chat: 'le chat',
    chien: 'le chien',
    vache: 'la vache',
    cheval: 'le cheval',
    mouton: 'le mouton',
    lion: 'le lion',
    elephant: 'l’éléphant',
    lapin: 'le lapin',
    oiseau: 'l’oiseau',
    poisson: 'le poisson',
  });
  const sprite = readFileSync('public/atlas/pictures.svg', 'utf8');
  const files = new Set(),
    drawings = new Set();
  assert.equal(subjects.animaux.entries.length, expected.length);
  for (const [id, word] of expected) {
    const a = subjects.animaux.entries.find((e) => e.id === id);
    assert.ok(a);
    assert.equal(a.word, word);
    assert.equal(a.word.replace(a.article, '').trim(), a.frenchName);
    assert.equal(a.image, `/atlas/animals/${id}.svg`);
    files.add(a.image);
    const original = sprite.match(
      new RegExp(`<symbol id="${id}" viewBox="0 0 160 128">([^]*?)</symbol>`),
    )?.[1];
    assert.ok(original);
    const plate = readFileSync('public' + a.image, 'utf8');
    assert.ok(plate.includes(original));
    assert.ok(plate.includes(`<title>${word}</title>`));
    drawings.add(original);
  }
  assert.equal(files.size, 10);
  assert.equal(drawings.size, 10);
});

test('shuffled animal clues, sample and accepted answer refer to one entry, independently of choice position', () => {
  for (const drill of ['match', 'find'] as const)
    for (const seed of [0, 27, 15321]) {
      const seen = new Set();
      for (let round = 0; round < 10; round++) {
        const q = question('animaux', { ...newBook(seed), round, drill, phase: 'practice' });
        assert.ok(q.sample?.kind === 'animal');
        const a = q.sample.animal;
        assert.equal(a, subjects.animaux.entries[q.target]);
        assert.equal(
          q.prompt,
          drill === 'match' ? `${a.clue} Qui suis-je ?` : `Où est ${a.word} ?`,
        );
        assert.ok(q.choices.includes(q.target));
        seen.add(a.id);
      }
      assert.equal(seen.size, 10);
    }
});
