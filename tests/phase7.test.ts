import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { applyCommand, initialLesson, isColor, isCommand, type Lesson } from '../shared/lesson.ts';
import { pigments } from '../shared/pigments.ts';
import atlas from '../src/lib/atlasNarration.json';
import studio from '../src/lib/narration.json';
import inventory from '../docs/review/phase7/voice-inventory.json';

const firstWord = (): Lesson => ({ ...initialLesson('couleurs'), colorPage: 'chevalet', step: 1 });

test('each easel pigment is a speakable brush selection, independent of both wet and dry paint', () => {
  let s = applyCommand(firstWord(), { type: 'demo' }).state;
  for (const [i, { id, word }] of pigments.entries()) {
    const choose = { type: 'swatch', color: id } as const;
    assert.ok(isCommand(choose));
    const prev = s.stroke;
    const key = isColor(id) ? id : (`atlas/couleurs-mot-${i}` as keyof typeof atlas);
    const clip = isColor(key) ? studio[key] : atlas[key];
    assert.equal(clip.text.replace(/\.$/, '').toLowerCase(), word);
    for (const time of [125, 20_000]) {
      const { state, cues } = applyCommand(s, choose, time);
      assert.equal(state.stroke, prev);
      assert.equal(state.step, 1);
      assert.equal(state.pigment, id);
      assert.deepEqual(cues, [{ kind: 'voice', clip: key }]);
      assert.deepEqual(applyCommand(state, { type: 'pronounce' }).cues, cues);
      s = state;
    }
    s = applyCommand(s, { type: 'applyPaint' }, 100).state;
    assert.deepEqual(s.stroke, { color: id, take: i + 1, since: 100, elapsed: 0 });
  }
  assert.equal(applyCommand(s, { type: 'clearCanvas' }).state.stroke, null);
});

test('the additional mixtures cannot change a teaching pot, answer, revision, or book', () => {
  for (const s of [
    firstWord(),
    { ...firstWord(), step: 6 },
    applyCommand(firstWord(), { type: 'review' }).state,
    { ...firstWord(), colorPage: 'cahier' as const },
  ]) {
    for (const { id } of pigments.filter((p) => !isColor(p.id))) {
      const { state, cues } = applyCommand(s, { type: 'swatch', color: id });
      assert.equal(state, s);
      assert.deepEqual(cues, []);
    }
  }
  for (const color of [null, 'bleu foncé', 'cyan', '__proto__'])
    assert.equal(isCommand({ type: 'swatch', color }), false);
});

test('every primary, shared replay and backup resolves to the inventoried local neural encoding', () => {
  const rows = new Map(inventory.files.map((r) => [r.path, r]));
  const refs = new Map<string, { text: string; path: string }>([
    ...Object.entries(atlas),
    ...Object.entries(studio),
  ]);
  for (const [key, s] of Object.entries(studio))
    if (s.fallback) refs.set(key + ':fallback', s.fallback);
  for (const [key, line] of refs) {
    const row = rows.get(line.path);
    assert.ok(row && row.keys.includes(key), key);
    assert.equal(row.text, line.text);
  }
  assert.equal(rows.size, 329);
  assert.equal(inventory.files.flatMap((r) => r.keys).length, refs.size);
  for (const row of rows.values()) {
    assert.match(row.path, /^\/audio\/(?:[\w-]+\/)*[\w-]+\.mp3$/);
    const bytes = readFileSync('public' + row.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), row.sha256, row.path);
    assert.notEqual(
      createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'),
      row.oldGitBlob,
      row.path,
    );
  }
});
