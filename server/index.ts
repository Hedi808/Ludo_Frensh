import express from 'express';
import { createServer } from 'node:http';
import { createServer as createSecureServer } from 'node:https';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { attachRealtime, phoneOrigin } from './realtime.ts';

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = Number(portIndex >= 0 ? args[portIndex + 1] : process.env.PORT || 5173);
const dev = args.includes('--dev');
const app = express();
app.disable('x-powered-by');
const { LF_TLS_CERT: cert, LF_TLS_KEY: key } = process.env;
if (Boolean(cert) !== Boolean(key))
  throw new Error('Set both LF_TLS_CERT and LF_TLS_KEY for HTTPS.');
if (cert && process.env.PUBLIC_ORIGIN && new URL(process.env.PUBLIC_ORIGIN).protocol !== 'https:')
  throw new Error('Use an https:// PUBLIC_ORIGIN for the TLS listener.');
const http =
  cert && key
    ? createSecureServer({ cert: readFileSync(cert), key: readFileSync(key) }, app)
    : createServer(app);
const localOrigin = `${cert ? 'https' : 'http'}://localhost:${port}`;
attachRealtime(http, process.env.LF_MOTION_REVIEW === '1');
app.get('/healthz', (_req, res) => res.json({ ok: true }));
if (dev) {
  const { createServer: createVite } = await import('vite');
  const vite = await createVite({
    server: { middlewareMode: true, hmr: { server: http } },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  if (!existsSync('dist/index.html')) throw new Error('Run npm run build before npm start.');
  app.use(express.static(resolve('dist')));
  app.get(['/', '/teacher', '/teacher/'], (_req, res) => res.sendFile(resolve('dist/index.html')));
}
http.listen(port, '0.0.0.0', () => {
  console.log(
    `LudoFrench classroom: ${localOrigin}/\nPhone on the same Wi-Fi: ${phoneOrigin(localOrigin)}/teacher`,
  );
});
