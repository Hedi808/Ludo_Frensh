import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialLesson as start, applyCommand, isCommand, ROUNDS } from '../shared/lesson.ts';
const initialLesson = () => ({...start('couleurs'),colorPage:'chevalet' as const}) as ReturnType<typeof start>;
import { direct, painted } from '../src/studio/direction.ts';
import { beatFor } from '../shared/cueSheet.ts';
import { envelopeOf, mouthAt } from '../src/lib/voiceEnvelope.ts';
test('all four waiting questions keep the answer out of the gaze, including during pronunciation', () => {
  for (const [n, word] of ROUNDS.entries()) {
    const s = applyCommand(initialLesson(), { type: 'jump', step: 5 + n }).state;
    for (const voice of [null, `find-${word}` as const])
      assert.equal(direct(s, { name: 'ask', at: 100 }, 300, voice, null, false).focus, 'audience');
    assert.equal(direct(s, null, 9500, null, 'rouge', false).focus, 'rouge');
  }
});
test('freeze and skip outrank a stroke; a stroke outranks celebration, speech and hover', () => {
  const s = {
    ...initialLesson(),
    activity: 'paint' as const,
    stroke: { color: 'vert' as const, take: 2, elapsed: 0, since: 100 },
  };
  const beat = { name: 'effort' as const, at: 200 };
  assert.equal(direct(s, beat, 400, 'intro', 'bleu', false).gesture, 'paint');
  assert.equal(direct({ ...s, paused: true }, beat, 400, 'intro', 'bleu', false).gesture, 'idle');
  assert.equal(direct(s, { name: 'skip', at: 215 }, 400, null, null, false).gesture, 'idle');
  assert.equal(painted(0.3), 0);
  assert.equal(painted(0.91), 1);
  assert(painted(0.6) > 0.4);
});
test('fresh live feedback expires and snapshots of a solved question never replay its reward', () => {
  const s = { ...initialLesson(), step: 5, outcome: 'correct' as const };
  assert.equal(direct(s, { name: 'correct', at: 100 }, 200, 'yes', null, false).gesture, 'cheer');
  assert.notEqual(
    direct(s, { name: 'correct', at: 100 }, 3000, null, null, false).gesture,
    'cheer',
  );
  assert.notEqual(direct(s, null, 500, null, null, false).gesture, 'cheer');
  const restart = applyCommand(s, { type: 'restart' });
  assert.equal(beatFor(s, { type: 'restart' }, restart.state), 'welcome');
});
test('mix, calm and optional music are validated, repeatable and survive restart without modifying progression', () => {
  let s = initialLesson();
  assert.equal(s.musicOn, false);
  assert.equal(s.mix.ambience, 0);
  for (const invalid of [
    { type: 'mix', bus: 'master', value: 1 },
    { type: 'mix', bus: 'music', value: NaN },
    { type: 'mix', bus: 'effects', value: 1.1 },
    { type: 'calm', value: 1 },
  ])
    assert.equal(isCommand(invalid), false);
  s = applyCommand(s, { type: 'mix', bus: 'narration', value: 0.45 }).state;
  s = applyCommand(s, { type: 'calm', value: true }).state;
  s = applyCommand(s, { type: 'restart' }).state;
  assert.equal(s.mix.narration, 0.45);
  assert(s.calm);
  assert.equal(applyCommand(s, { type: 'skip' }).state, s);
});
test('speech envelope responds to real bursts, tracks their relative levels, rests across a gap and ends in silence', () => {
  const pcm = new Float32Array(24000);
  for (let i = 2000; i < 19000; i++)
    if (i < 5500 || i > 15000) pcm[i] = Math.sin(i * 0.11) * (i < 5500 ? 0.07 : 0.28);
  const env = envelopeOf(pcm, 24000);
  const at = (t: number) => mouthAt(env, t, 0.015);
  assert.equal(at(0.01), 0);
  assert(at(0.17) > 0.2);
  assert(at(0.52) < 0.01);
  assert(at(0.7) > at(0.17) * 2);
  assert.equal(at(2), 0);
});
