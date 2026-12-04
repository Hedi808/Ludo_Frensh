// Bake poses from the production sculpt. No Blender rebuild or new runtime renderer.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
const three = resolve('node_modules/three'),
  output = resolve('public/atlas');
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost').pathname;
    if (url === '/') {
      res.setHeader('Content-Type', 'text/html');
      return res.end(
        '<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>',
      );
    }
    const file =
      url === '/fox.glb'
        ? resolve('public/studio/atelier.glb')
        : url === '/poses.js'
          ? resolve('art/atlas-poses.js')
          : resolve(three, '.' + url.slice(6));
    if (
      !['/fox.glb', '/poses.js'].includes(url) &&
      (!url.startsWith('/three/') || !file.startsWith(three + sep))
    )
      throw Error();
    res.setHeader(
      'Content-Type',
      url.endsWith('.js') ? 'application/javascript' : 'application/octet-stream',
    );
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const browser = await chromium.launch({ channel: 'chromium' });
try {
  const p = await browser.newPage();
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await mkdir(output, { recursive: true });
  const poses = await p.evaluate(async () => (await import('/poses.js')).bake());
  for (const [pose, data] of Object.entries(poses))
    await writeFile(
      resolve(output, `ludo-${pose}.webp`),
      Buffer.from(data.split(',')[1], 'base64'),
    );
  console.log('Baked Ludo:', Object.keys(poses).join(', '));
} finally {
  await browser.close();
  server.close();
}
