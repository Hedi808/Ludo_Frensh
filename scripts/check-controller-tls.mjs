// Smoke-test a running TLS listener with a VALID certificate and both transports.
// Pass only the public issuing CA certificate, never a private key.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { get } from 'node:https';
import { once } from 'node:events';
import { io } from 'socket.io-client';
const [url, caPath] = process.argv.slice(2);
if (!url || new URL(url).protocol !== 'https:')
  throw Error('Usage: node scripts/check-controller-tls.mjs https://host:port [rootCA.pem]');
const origin = new URL(url).origin,
  ca = caPath ? await readFile(caPath) : undefined;
const deadline = AbortSignal.timeout(12000);
for (const path of ['/healthz', '/', '/teacher']) {
  const body = await new Promise((done, fail) =>
    get(origin + path, { ca, signal: deadline }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (s) => (text += s));
      res.on('end', () =>
        res.statusCode === 200 ? done(text) : fail(Error(`HTTP ${res.statusCode}`)),
      );
    }).on('error', fail),
  );
  assert.ok(path === '/healthz' ? JSON.parse(body).ok : body.includes('id="root"'));
}
const peers = [];
try {
  async function connect() {
    const socket = io(origin, {
      ca,
      forceNew: true,
      reconnection: false,
      autoConnect: false,
      transports: ['polling', 'websocket'],
    });
    peers.push(socket);
    const connected = new Promise((ok, fail) =>
      socket.once('connect', ok).once('connect_error', fail),
    );
    socket.connect();
    const engine = socket.io.engine;
    assert.equal(engine.transport.name, 'polling');
    const upgraded = once(engine, 'upgrade', { signal: deadline });
    await Promise.all([connected, upgraded]);
    assert.equal(engine.transport.name, 'websocket');
    return socket;
  }
  const screen = await connect(),
    remote = await connect();
  const room = await screen.timeout(2000).emitWithAck('room:join', { role: 'screen' });
  assert.ok(room.ok);
  assert.equal(room.view.origin, origin);
  const teacher = await remote
    .timeout(2000)
    .emitWithAck('room:join', { role: 'teacher', code: room.ticket.code });
  assert.ok(teacher.ok);
  const aim = once(screen, 'pointer', { signal: deadline });
  if(teacher.view.motionReview)remote.emit('pointer:aim', { x: 0.25, y: 0.75 });
  else remote.emit('pointer:move',{x:-.25,y:.25});
  assert.deepEqual((await aim)[0], { x: 0.25, y: 0.75 });
  console.log(
    'Certificate and hostname verified; both routes, advertised origin, HTTPS polling → WSS upgrades, pairing and pointer delivery passed.',
  );
} finally {
  for (const s of peers) s.close();
}
