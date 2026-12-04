import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCommand,
  COLORS,
  ROUNDS,
  colorOf,
  initialLesson as start,
  isCommand,
  LAST_STEP,
  paintFraction,
  type Command,
} from '../shared/lesson.ts';
const initialLesson = () => ({...start('couleurs'),colorPage:'chevalet' as const}) as ReturnType<typeof start>;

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

test('paint is teacher-triggered and pause/reconnect preserves the stroke, without advancing', () => {
  let s = applyCommand(initialLesson(), { type: 'next' }).state;
  s = applyCommand(s, { type: 'demo' }, 1000).state;
  assert.equal(applyCommand(s, { type: 'applyPaint' }, 1200).state.stroke, null);
  s = applyCommand(s, { type: 'swatch', color: 'jaune' }, 1500).state;
  s = applyCommand(s, { type: 'applyPaint' }, 2000).state;
  const halfway = paintFraction(s.stroke, 2975);
  assert.equal(halfway, 0.5);
  s = applyCommand(s, { type: 'pause' }, 2975).state;
  assert.equal(paintFraction(s.stroke, 10000), halfway);
  const resumed = applyCommand(JSON.parse(JSON.stringify(s)), { type: 'pause' }, 12000);
  assert.deepEqual(resumed.cues, [{ kind: 'paint' }]); // Re-enter the existing Foley take at its held offset.
  s = resumed.state;
  assert.equal(paintFraction(s.stroke, 12000), halfway);
  assert.equal(paintFraction(s.stroke, 14100), 1);
  assert.equal(s.step, 1);
  s = applyCommand(s, { type: 'applyPaint' }, 15000).state;
  assert.equal(s.stroke?.take, 2);
  s = applyCommand(s, { type: 'clearCanvas' }, 15100).state;
  assert.equal(s.stroke, null);
  s = applyCommand(s, { type: 'next' }, 16000).state;
  assert.equal(s.activity, 'guide');
  assert.equal(s.step, 2);
});
test('teacher can hide a reveal, revise and return without modifying the recorded answer', () => {
  let s = applyCommand(initialLesson(), { type: 'restartActivity' }).state;
  s = applyCommand(s, { type: 'reveal' }).state;
  s = applyCommand(s, { type: 'hideAnswer' }).state;
  assert.equal(s.choice, null);
  s = applyCommand(s, { type: 'swatch', color: 'bleu' }).state;
  assert.equal(s.outcome, 'correct');
  s = applyCommand(s, { type: 'review' }).state;
  assert.deepEqual(applyCommand(s, { type: 'swatch', color: 'rouge' }).cues, [
    { kind: 'voice', clip: 'rouge' },
  ]);
  s = applyCommand(s, { type: 'backToLesson' }).state;
  assert.equal(s.outcome, 'correct');
  assert.equal(s.choice, 'bleu');
  assert.equal(applyCommand(s, { type: 'applyPaint' }).state, s);
  assert.equal(isCommand({ type: {} }), false);
});
