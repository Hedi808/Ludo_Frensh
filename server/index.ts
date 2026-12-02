import express from 'express';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { attachRealtime, phoneOrigin } from './realtime.ts';

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = Number(portIndex >= 0 ? args[portIndex + 1] : process.env.PORT || 5173);
const dev = args.includes('--dev');
const app = express();
app.disable('x-powered-by');
const http = createServer(app);
attachRealtime(http);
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
    `LudoFrench classroom: http://localhost:${port}/\nPhone on the same Wi-Fi: ${phoneOrigin(`http://localhost:${port}`)}/teacher`,
  );
});
