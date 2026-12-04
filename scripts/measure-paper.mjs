// Headed, local freehand workload. DOM timings are not WebGL frame submissions.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const [url, out] = process.argv.slice(2);
if (!url || !out) throw Error('Usage: node scripts/measure-paper.mjs URL report.json');
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: [
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
  ],
});
try {
  const cdp = await browser.newBrowserCDPSession(),
    info = await cdp.send('SystemInfo.getInfo'),
    samples = [];
  for (const mode of ['low', 'balanced']) {
    const c = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    try {
      const p = await c.newPage();
      await p.addInitScript((q) => localStorage.setItem('lf:graphics:v2', q), mode);
      let edits = 0;
      p.on('websocket', (ws) =>
        ws.on('framesent', ({ payload }) => {
          if (String(payload).includes('"paper:edit"')) edits++;
        }),
      );
      await p.goto(url);
      await p.locator('[data-portal=couleurs]').click();
      await p.getByRole('button', { name: 'Cahier de coloriage', exact: true }).click();
      await p.getByRole('button', { name: 'Pinceau', exact: true }).click();
      await p.bringToFront();
      const m = await p.locator('.ink-paper').evaluate((s) => {
        const m = s.getScreenCTM();
        return [m.a, m.d, m.e, m.f];
      });
      const at = (i) => [
        m[2] + (50 + (540 * i) / 240) * m[0],
        m[3] + (190 + 65 * Math.sin(i / 14)) * m[1],
      ];
      await p.mouse.move(...at(0));
      await p.mouse.down();
      const before = edits;
      await p.evaluate(async () => {
        const lock = await navigator.wakeLock.request('screen'),
          times = [],
          start = performance.now(),
          long = [];
        let mutations = 0,
          raf;
        const watch = new MutationObserver((recs) => (mutations += recs.length));
        watch.observe(document.querySelector('.creative'), {
          childList: true,
          attributes: true,
          subtree: true,
          characterData: true,
        });
        const tasks = new PerformanceObserver((list) =>
          long.push(...list.getEntries().map((e) => e.duration)),
        );
        tasks.observe({ entryTypes: ['longtask'] });
        const frame = (t) => {
          times.push(t);
          raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
        window.endSample = () => {
          cancelAnimationFrame(raf);
          watch.disconnect();
          tasks.disconnect();
          const canvas = document.querySelector('.ink-paper canvas'),
            dt = times
              .slice(1)
              .map((t, i) => t - times[i])
              .sort((a, b) => a - b);
          if (document.hidden || lock.released) throw Error('Interrupted display');
          void lock.release();
          return {
            elapsedMs: Math.round(performance.now() - start),
            frames: times.length,
            p95FrameIntervalMs: dt[Math.floor(dt.length * 0.95)],
            maxFrameIntervalMs: dt.at(-1),
            longTasks: long,
            domMutationsDuringMoves: mutations,
            inkBuffer: [canvas.width, canvas.height],
            studioModelRequested: performance
              .getEntriesByType('resource')
              .some((r) => r.name.includes('atelier.glb')),
          };
        };
      });
      for (let i = 1; i <= 240; i++) await p.mouse.move(...at(i));
      const sample = await p.evaluate(() => window.endSample());
      const during = edits - before;
      await p.mouse.up();
      await p.getByRole('button', { name: 'Annuler le geste', exact: true }).waitFor();
      await p.waitForFunction(() => !document.querySelector('.journal-tools button').disabled);
      samples.push({
        mode,
        ...sample,
        moves: 240,
        inkPacketsDuringMoves: during,
        inkPacketsAfterLift: edits - before,
      });
    } finally {
      await c.close();
    }
  }
  const report = {
    chrome: browser.version(),
    gpu: info.gpu.auxAttributes?.glRenderer ?? info.gpu.devices[0]?.deviceString,
    viewport: '1280x720, deviceScaleFactor 2',
    samples,
  };
  await writeFile(out, JSON.stringify(report, null, 2));
  console.log(report);
} finally {
  await browser.close();
}
