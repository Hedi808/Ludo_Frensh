import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCommand,
  COLORS,
  ROUNDS,
  colorOf,
  initialLesson,
  isCommand,
  LAST_STEP,
  type Command,
} from '../shared/lesson.ts';

test('the teacher visits all four words, all four questions, and a bounded ending', () => {
  let s = initialLesson();
  assert.equal(applyCommand(s, { type: 'previous' }).state.step, 0);
  for (const word of COLORS) {
    s = applyCommand(s, { type: 'next' }).state;
    assert.equal(colorOf(s.step), word);
    assert.deepEqual(applyCommand(s, { type: 'pronounce' }).cues, [{ kind: 'voice', clip: word }]);
  }
  for (const word of ROUNDS) {
    s = applyCommand(s, { type: 'next' }).state;
    const correct = applyCommand(s, { type: 'swatch', color: word });
    assert.equal(correct.state.outcome, 'correct');
    assert.equal(correct.state.step, s.step);
    s = correct.state;
  }
  const end = applyCommand(s, { type: 'next' });
  assert.equal(end.state.step, LAST_STEP);
  assert.deepEqual(end.cues, [{ kind: 'celebrate' }]);
  assert.equal(applyCommand(end.state, { type: 'next' }).state.step, LAST_STEP);
});
test('retry and reveal are teacher-paced and never count as a scored attempt', () => {
  const first = applyCommand(initialLesson(), { type: 'restartActivity' }).state;
  const retry = applyCommand(first, { type: 'swatch', color: 'rouge' });
  assert.equal(retry.state.outcome, 'retry');
  assert.equal(retry.state.step, 5);
  const revealed = applyCommand(retry.state, { type: 'reveal' }).state;
  assert.equal(revealed.choice, 'bleu');
  assert.equal(revealed.outcome, 'revealed');
  assert.equal(applyCommand(revealed, { type: 'swatch', color: 'vert' }).state, revealed);
  const reset = applyCommand(revealed, { type: 'restartActivity' }).state;
  assert.equal(reset.outcome, 'waiting');
  assert.equal(reset.choice, null);
});
test('restart preserves the classroom mix and clears activity and spotlight state', () => {
  let s = initialLesson();
  for (const c of [
    { type: 'volume', value: 0.35 },
    { type: 'mute' },
    { type: 'jump', step: 8 },
    { type: 'spotlight' },
    { type: 'reveal' },
    { type: 'restart' },
  ] as Command[])
    s = applyCommand(s, c).state;
  assert.deepEqual(s, { ...initialLesson(), volume: 0.35, muted: true });
});
test('invalid payloads cannot create invalid lesson states', () => {
  for (const x of [
    null,
    {},
    'next',
    { type: 'jump', step: -2 },
    { type: 'jump', step: 1.2 },
    { type: 'swatch', color: 'purple' },
    { type: 'volume', value: Infinity },
  ])
    assert.equal(isCommand(x), false);
});
