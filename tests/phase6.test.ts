import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { applyCommand, initialLesson, isCommand } from '../shared/lesson.ts';
import { bookVoice, question, availableDrills } from '../shared/book.ts';
import { pigments } from '../shared/pigments.ts';
import {
  blankPaper,
  editPaper,
  fillsOf,
  MAX_MARKS,
  MAX_POINTS,
  validEdit,
  visibleMarks,
  type Edit,
} from '../shared/paper.ts';
import { templateIds, templates } from '../shared/templates.ts';
const launch = () =>
  applyCommand(initialLesson(), { type: 'openSubject', subject: 'couleurs' }, 37);
test('the twelve pigment specimens and five optional shades have indexed, matching local French takes and primary paint values', () => {
  const basic = [
    'rouge|#dc4842|la pomme',
    'bleu|#387dce|le bateau',
    'jaune|#ffd046|le soleil',
    'vert|#489956|la feuille',
    'orange|#f39027|l’orange',
    'violet|#8351ac|le raisin',
    'rose|#ee8cb5|la tulipe',
    'marron|#865536|l’ours',
    'noir|#272831|le chapeau',
    'blanc|#ffffff|le nuage',
    'gris|#92999e|le galet',
    'turquoise|#32bdba|le poisson',
  ];
  assert.deepEqual(
    pigments.slice(0, 12).map((p) => [p.word, p.hex, p.object].join('|')),
    basic,
  );
  assert.deepEqual(
    pigments.slice(12).map((p) => p.word),
    ['beige', 'bleu clair', 'bleu foncé', 'vert clair', 'vert foncé'],
  );
  const art = readFileSync('public/atlas/pigments.svg', 'utf8'),
    cat = JSON.parse(readFileSync('src/lib/atlasNarration.json', 'utf8'));
  let s = launch().state;
  for (const [i, p] of pigments.entries()) {
    assert.ok(art.includes(`<symbol id="${p.id}" viewBox="0 0 160 128"><g color="${p.hex}">`));
    const cmd = {
      type: 'bookPick' as const,
      subject: 'couleurs' as const,
      turn: s.book.turn,
      item: i,
    };
    const picked = applyCommand(s, cmd);
    s = picked.state;
    const clip = bookVoice('couleurs', s.book);
    assert.deepEqual(picked.cues, [{ kind: 'voice', clip }]);
    assert.equal(cat[clip].text, p.word);
    assert.ok(existsSync('public' + cat[clip].path));
    assert.deepEqual(applyCommand(s, { type: 'pronounce' }).cues, picked.cues);
    assert.deepEqual(applyCommand(s, cmd).cues, []);
  }
});
test('returning from the colouring book or easel restores the swatch silently; replay speaks it once', () => {
  const opened = launch().state;
  let s = applyCommand(opened, {
    type: 'bookPick',
    subject: 'couleurs',
    turn: opened.book.turn,
    item: 11,
  }).state;
  for (const page of ['cahier', 'nuancier', 'chevalet', 'nuancier'] as const) {
    const changed = applyCommand(s, { type: 'colorPage', page });
    assert.deepEqual(changed.cues, []);
    s = changed.state;
  }
  assert.equal(s.book.index, 11);
  assert.deepEqual(applyCommand(s, { type: 'pronounce' }).cues, [
    { kind: 'voice', clip: 'atlas/couleurs-mot-11' },
  ]);
});
for (const drill of availableDrills('couleurs'))
  test(`colour game ${drill}: every specimen, offered wrong/right answer and one teacher-controlled progression`, () => {
    const cat = JSON.parse(readFileSync('src/lib/atlasNarration.json', 'utf8'));
    let s = applyCommand(launch().state, { type: 'bookMode', mode: drill }).state;
    const seen = new Set();
    for (let i = 0; i < pigments.length; i++) {
      const q = question('couleurs', s.book);
      seen.add(q.target);
      assert.equal(
        q.visual,
        drill === 'find' ? 'swatches' : drill === 'identify' ? 'words' : 'paintObjects',
      );
      if (drill !== 'find') {
        assert.ok(q.sample?.kind === 'paintObject' || q.sample?.kind === 'paintChip');
        assert.equal(q.sample.pigment, pigments[q.target]);
      }
      assert.equal(cat[bookVoice('couleurs', s.book)].text, q.prompt);
      const pick = (item: number) =>
        applyCommand(s, { type: 'bookPick', subject: 'couleurs', turn: s.book.turn, item });
      s = pick(q.choices.find((i) => i !== q.target)!).state;
      assert.equal(s.book.result, 'retry');
      s = pick(q.target).state;
      assert.equal(s.book.result, 'correct');
      assert.equal(s.book.round, i);
      s = applyCommand(s, { type: 'next' }).state;
    }
    assert.equal(seen.size, 17);
    assert.equal(s.book.phase, 'finish');
  });
test('journal undo, redo, erasing and undoable clear preserve the original action and drop only an abandoned redo branch', () => {
  const fill: Edit = { kind: 'fill', color: 'rose', region: 0 },
    stroke: Edit = { kind: 'stroke', tool: 'brush', size: 14, color: 'vert', xy: [1, 2, 10, 20] },
    eraser: Edit = { ...stroke, tool: 'eraser' };
  let s = blankPaper();
  const act = (e: Edit) => (s = editPaper(s, 'maison', e));
  act(fill);
  act(stroke);
  act(eraser);
  act({ kind: 'undo' });
  assert.deepEqual(visibleMarks(s), [fill, stroke]);
  act({ kind: 'redo' });
  assert.deepEqual(visibleMarks(s), [fill, stroke, eraser]);
  act({ kind: 'clear' });
  assert.deepEqual(fillsOf(s), {});
  act({ kind: 'undo' });
  assert.deepEqual(fillsOf(s), { 0: 'rose' });
  act({ kind: 'undo' });
  act({ kind: 'fill', color: 'bleu', region: 1 });
  assert.equal(editPaper(s, 'maison', { kind: 'redo' }), s);
  assert.equal(s.marks[1], stroke);
});
test('bounded vector packets, closed region ids and desk commands reject invalid data; even a full page can be cleared and undone', () => {
  const base = { kind: 'stroke', tool: 'brush', size: 14, color: 'rouge', xy: [0, 0, 640, 420] };
  for (const msg of [
    { ...base, xy: [0, 0, 1] },
    { ...base, xy: [641, 0] },
    { ...base, xy: [0, NaN] },
    { ...base, xy: Array(MAX_POINTS * 2 + 2).fill(0) },
    { ...base, size: 100 },
    { ...base, color: 'none' },
    { kind: 'fill', color: 'bleu', region: 999 },
  ])
    assert.equal(validEdit(msg, 'maison'), false);
  for (const cmd of [
    { type: 'inkColor', color: 'cyan' },
    { type: 'inkTemplate', template: '__proto__' },
    { type: 'inkTool', tool: 'pen' },
    { type: 'inkSize', size: 256 },
  ])
    assert.equal(isCommand(cmd), false);
  let p = blankPaper();
  for (let i = 0; i < MAX_MARKS; i++) p = editPaper(p, 'chat', base as Edit);
  assert.equal(p.cursor, MAX_MARKS);
  assert.equal(editPaper(p, 'chat', base as Edit), p);
  let cleared = editPaper(p, 'chat', { kind: 'clear' });
  assert.deepEqual(visibleMarks(cleared), []);
  assert.equal(editPaper(cleared, 'chat', { kind: 'undo' }).cursor, MAX_MARKS);
  cleared = editPaper(cleared, 'chat', base as Edit);
  assert.equal(cleared.marks.length, 1);
  assert.equal(templateIds.length, 8);
  for (const id of templateIds) {
    assert.ok(templates[id].regions.length >= 3);
    assert.ok(templates[id].regions.every((r) => /z$/i.test(r.d)));
  }
});
test('only the bound projector reads/commits its active page, rejects stale revisions and restores separate templates on rejoin', async (t) => {
  const { createServer } = await import('node:http'),
    { attachRealtime } = await import('../server/realtime.ts'),
    { io } = await import('socket.io-client');
  const h = createServer(),
    server = attachRealtime(h);
  await new Promise<void>((ok) => h.listen(0, '127.0.0.1', ok));
  const url = `http://127.0.0.1:${(h.address() as import('node:net').AddressInfo).port}`;
  const connect = () => io(url, { forceNew: true, transports: ['websocket'], reconnection: false });
  const screen = connect(),
    phone = connect(),
    resumed = connect();
  t.after(async () => {
    screen.close();
    phone.close();
    resumed.close();
    await server.close();
  });
  const room = await screen.timeout(3000).emitWithAck('room:join', { role: 'screen' });
  await phone.timeout(3000).emitWithAck('room:join', { role: 'teacher', code: room.ticket.code });
  const msg = { id: 'maison', rev: 0, edit: { kind: 'fill', color: 'turquoise', region: 0 } };
  const send = (s: typeof screen) => s.timeout(3000).emitWithAck('paper:edit', msg);
  assert.equal(await send(screen), null);
  screen.emit('command', { type: 'openSubject', subject: 'couleurs' });
  screen.emit('command', { type: 'colorPage', page: 'cahier' });
  assert.equal(await send(screen), 1);
  assert.equal(await send(screen), null);
  assert.equal(await send(phone), null);
  screen.emit('command', { type: 'inkTemplate', template: 'fleur' });
  assert.equal(await screen.timeout(3000).emitWithAck('paper:read', 'maison'), null);
  assert.deepEqual(await screen.timeout(3000).emitWithAck('paper:read', 'fleur'), blankPaper());
  screen.close();
  const r = await resumed
    .timeout(3000)
    .emitWithAck('room:join', { role: 'screen', ...room.ticket });
  assert.ok(r.ok);
  resumed.emit('command', { type: 'inkTemplate', template: 'maison' });
  assert.deepEqual(fillsOf(await resumed.timeout(3000).emitWithAck('paper:read', 'maison')), {
    0: 'turquoise',
  });
});
