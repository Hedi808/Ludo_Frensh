// Review a real production session. Only the classroom is recorded. The phone
// screenshot masks its class number; no pairing dialog is captured on video.
import { chromium } from '@playwright/test';
import { mkdir, mkdtemp, writeFile, rm, copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
const origin = process.argv[2] || 'http://localhost:5173',
  out = process.argv[3] || 'docs/review/phase3';
await mkdir(out, { recursive: true });
const tmp = await mkdtemp(join(tmpdir(), 'lf-motion-'));
const browser = await chromium.launch({ channel: 'chrome', headless: false });
try {
  const c = await browser.newContext({
    viewport: { width: 1440, height: 810 },
    deviceScaleFactor: 1,
    recordVideo: { dir: tmp, size: { width: 1280, height: 720 } },
  });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errs.push(m.text());
  });
  await p.addInitScript(() => {
    const orig = AudioNode.prototype.connect;
    let rec;
    AudioNode.prototype.connect = function (...args) {
      if (args[0] instanceof AudioDestinationNode && !rec) {
        const dest = this.context.createMediaStreamDestination();
        orig.call(this, dest);
        rec = new MediaRecorder(dest.stream, { mimeType: 'audio/webm;codecs=opus' });
        const chunks = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        rec.start();
        window.finishMix = () =>
          new Promise((resolve) => {
            rec.onstop = async () => {
              const b = await new Blob(chunks).arrayBuffer();
              let raw = '';
              const u = new Uint8Array(b);
              for (let j = 0; j < u.length; j += 4096)
                raw += String.fromCharCode(...u.subarray(j, j + 4096));
              resolve(btoa(raw));
            };
            rec.stop();
          });
      }
      return orig.apply(this, args);
    };
  });
  const shot = (name) =>
    p.screenshot({ path: join(out, name + '.webp'), type: 'webp', quality: 86, scale: 'css' });
  const b = (page, n) => page.getByRole('button', { name: n, exact: true });
  await p.goto(origin);
  await b(p,'Les couleurs').click();
  await b(p,'Chevalet de Ludo').click();
  await p.locator('canvas[data-studio=live]').waitFor();
  await p.evaluate(() => document.fonts.ready);
  await shot('welcome');
  const code = await p.evaluate(() => JSON.parse(sessionStorage.getItem('lf:screen:v1')).code);
  const pc = await browser.newContext({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
  });
  const ph = await pc.newPage();
  await ph.goto(origin + '/teacher');
  await ph.getByRole('textbox').fill(code);
  await ph.getByRole('button', { name: /Rejoindre/ }).click();
  await ph.getByText('Connecté', { exact: true }).waitFor();
  await b(ph,'Leçon').click();
  await p.bringToFront();
  await b(p, 'Écouter Ludo').click();
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.jaw >= 45);
  await shot('speech');
  await p.waitForFunction(() => !document.querySelector('.classroom').dataset.speaking);
  await b(ph, 'Suivant').click();
  await p.locator('h1').filter({ hasText: 'rouge' }).waitFor();
  await p.waitForFunction(
    () => +getComputedStyle(document.querySelector('.slate-copy')).opacity > 0.99,
  );
  await shot('discovery');
  await b(ph, 'Suivant').click();
  await b(ph, 'Suivant').click();
  await b(ph, 'Ouvrir la démonstration').click();
  await b(ph, 'jaune').click();
  await b(ph, 'Peindre le soleil').click();
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.paint >= 58);
  await shot('paint');
  await p.waitForFunction(() => document.querySelector('canvas').dataset.paint === '100');
  await b(p, '3 Jeu').click();
  await p.waitForFunction(
    () => +getComputedStyle(document.querySelector('.slate-copy')).opacity > 0.99,
  );
  await shot('question');
  await b(ph, 'rouge').click();
  await p.waitForFunction(() => document.querySelector('canvas').dataset.mood === 'encourage');
  await shot('retry');
  await b(ph, 'bleu').click();
  await p.getByTestId('celebration').waitFor();
  await shot('correct');
  await b(ph, 'Célébrer').click();
  await p.waitForTimeout(380); // Deliberately show the apex of the gesture in the review still.
  await shot('celebration');
  await b(ph, 'Passer le geste').click();
  await b(ph, 'Mode calme').click();
  await b(ph, 'Prononcer').click();
  await p.waitForFunction(
    () =>
      document.querySelector('.classroom').dataset.quiet === 'true' &&
      document.querySelector('.classroom').dataset.speaking === 'find-bleu',
  );
  await b(ph, 'Célébrer').click();
  await p.getByTestId('celebration').waitFor();
  await shot('calm');
  await ph.getByText('Réglages du son', { exact: true }).click();
  await ph.locator('.notice').waitFor({ state: 'hidden' });
  await ph
    .locator('.sound-desk')
    .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await ph.screenshot({
    path: join(out, 'phone-mixer.webp'),
    type: 'webp',
    quality: 88,
    mask: [ph.locator('.class-code-small')],
    maskColor: '#ebe6de',
  });
  await b(ph, 'Arrêter le son').click();
  await b(ph, 'Mode calme').click();
  await b(p, '4 Bravo !').click();
  await p.waitForFunction(() => document.querySelector('canvas').dataset.mood === 'bow');
  await p.waitForTimeout(420); // Show the bow while the concluding ribbon is visible.
  await shot('conclusion');
  await b(ph, 'Prononcer').click();
  await p.waitForFunction(() => document.querySelector('.classroom').dataset.speaking === 'bravo');
  await p.waitForFunction(() => !document.querySelector('.classroom').dataset.speaking);
  const audio = await p.evaluate(() => window.finishMix());
  await writeFile(join(out, 'classroom-mix.webm'), Buffer.from(audio, 'base64'));
  await pc.close();
  const video = p.video();
  await c.close();
  await copyFile(await video.path(), join(out, 'after-motion.webm'));
  console.log('Motion + local digital mixer recorded. Browser issues:', errs);
  if (errs.length) process.exitCode = 1;
} finally {
  await browser.close();
  await rm(tmp, { recursive: true, force: true });
}
