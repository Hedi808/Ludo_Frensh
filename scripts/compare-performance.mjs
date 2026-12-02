// Print the Phase 3 review tables without averaging percentiles across presets.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const paths = process.argv.slice(2);
if (paths.length !== 2)
  throw Error('Usage: node scripts/compare-performance.mjs before.json after.json');
const [before, after] = await Promise.all(
  paths.map(async (path) => JSON.parse(await readFile(path, 'utf8'))),
);
for (const field of [
  'browser',
  'viewport',
  'seconds',
  'warmupSeconds',
  'repetitions',
  'conditions',
])
  assert.deepEqual(before[field], after[field], field);
for (const report of [before, after]) {
  assert.equal(report.samples.length, 18);
  assert(
    report.samples.every((s) => s.comparable),
    'Unmatched resolution or visibility. See raw reports.',
  );
}
const keys = [
  'balanced idle',
  'balanced speech',
  'balanced paint',
  'balanced reward',
  'balanced pointer',
  'high idle',
  'high paint',
  'low idle',
  'low paint',
];
const rows = keys.map((key) => {
  const [quality, work] = key.split(' ');
  const sets = [before, after].map((report) =>
    report.samples
      .filter((s) => s.quality === quality && s.task === work)
      .sort((a, b) => a.rep - b.rep),
  );
  for (const run of sets)
    assert.deepEqual(
      run.map((s) => s.rep),
      [1, 2],
    );
  for (const s of sets.flat()) {
    assert.equal(s.gpu, before.samples[0].gpu);
    assert.deepEqual(s.buffer, sets[0][0].buffer);
  }
  return { key, sets };
});
const range = (s, k, places) => {
  const v = s.map((r) => r[k]);
  const low = Math.min(...v).toFixed(places),
    high = Math.max(...v).toFixed(places);
  return low === high ? low : `${low}–${high}`;
};
const sum = (s, k) => s.reduce((total, r) => total + r[k], 0);
const show = (rows, cells) => {
  for (const row of rows) console.log(`| ${[row.key, ...cells(row.sets)].join(' | ')} |`);
};
console.log(
  '| Preset / task | Submissions/s (V0.2 → Phase 3) | p50 ms | p95 ms | Late / missed slots (summed) |',
);
console.log('| --- | --- | --- | --- | --- |');
show(rows, (sets) => [
  ...['fps', 'p50Ms', 'p95Ms'].map((k) => sets.map((s) => range(s, k, 1)).join(' → ')),
  sets.map((s) => `${sum(s, 'lateIntervals')} / ${sum(s, 'missedSlots')}`).join(' → '),
]);
console.log(
  '\n| Preset / task | Calls | Triangles | CDP main / script ms per 12 s | Phase 3 pose ms / frame |',
);
console.log('| --- | --- | --- | --- | --- |');
show(rows, (sets) => [
  ...['calls', 'triangles'].map((k) => sets.map((s) => range(s, k, 0)).join(' → ')),
  sets
    .map(
      (s) =>
        `${Math.round(sum(s, 'mainTaskMs') / s.length)} / ${Math.round(sum(s, 'scriptMs') / s.length)}`,
    )
    .join(' → '),
  range(sets[1], 'poseMeanMs', 3),
]);
console.log('\nNavigation → live marker by preset (ms):');
for (const { key, sets } of rows.filter((r) => r.key.endsWith(' idle')))
  console.log(key, sets.map((s) => s[0].liveLoadMs).join(' → '));
