// DOM presentation test. These are browser animation-frame intervals, not WebGL submissions.
import { chromium } from '@playwright/test';
import { io } from 'socket.io-client';
import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
const [origin, out] = process.argv.slice(2);
if (!origin || !out) throw Error('Usage: node scripts/measure-atlas.mjs URL report.json');
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: [
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
  ],
});
let remote;
try {
  const ctx = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    }),
    p = await ctx.newPage(),
    cdp = await ctx.newCDPSession(p);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(origin);
  await p.getByRole('button', { name: 'Connecter le téléphone' }).click();
  const href = await p.getByRole('link', { name: 'Ouvrir' }).getAttribute('href');
  remote = io(origin, { transports: ['websocket'], forceNew: true });
  const claimed = await remote
    .timeout(5000)
    .emitWithAck('room:join', { role: 'teacher', code: new URL(href).searchParams.get('code') });
  if (!claimed.ok) throw Error('Pairing failed');
  await p.getByRole('dialog').waitFor({ state: 'hidden' });
  await p.bringToFront();
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp.send('Performance.enable');
  await p.evaluate(async () => {
    window.lock = await navigator.wakeLock.request('screen');
  });
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    );
  const results = [];
  for (const stage of ['Accueil', 'Camille idle', 'Camille + pad']) {
    let timer;
    if (stage === 'Camille idle') {
      await p.getByRole('button', { name: 'Le corps humain', exact: true }).click();
      await p.getByRole('button', { name: 'Découvrir', exact: true }).click();
    }
    if (stage === 'Camille + pad') {
      let i = 0;
      timer = setInterval(() => {
        const a = i++ * 0.1;
        remote.volatile.emit('pointer:move', {
          x: 0.3 * (Math.sin(a + 0.1) - Math.sin(a)),
          y: 0.19 * (Math.sin((a + 0.1) * 0.7) - Math.sin(a * 0.7)),
        });
      }, 34);
    }
    try {
      await wait(2300);
      const start = await metrics();
      const sample = await p.evaluate(
        () =>
          new Promise((ok, fail) => {
            const long = [];
            const watch = new PerformanceObserver((list) =>
              long.push(...list.getEntries().map((e) => e.duration)),
            );
            watch.observe({ entryTypes: ['longtask'] });
            const updates=[];const pointer=new MutationObserver(()=>updates.push(performance.now()));
            pointer.observe(document.querySelector('.pointer-layer'),{attributes:true,attributeFilter:['style']});
            const times = [];
            let edges = 0;
            const hidden = () => {
              if (document.hidden) edges++;
            };
            document.addEventListener('visibilitychange', hidden);
            const frame = (t) => {
              times.push(t);
              if (t - times[0] < 8000) {
                requestAnimationFrame(frame);
                return;
              }
              watch.disconnect();
              pointer.disconnect();
              document.removeEventListener('visibilitychange', hidden);
              if (document.hidden || edges || window.lock.released) {
                fail(Error('Display interrupted'));
                return;
              }
              const dt = times
                  .slice(1)
                  .map((n, i) => n - times[i])
                  .sort((a, b) => a - b),
                n = dt.length;
              ok({
                frames: n,
                elapsedMs: t - times[0],
                p95Ms: dt[Math.floor(n * 0.95)],
                maxMs: dt[n - 1],
                longTasks: long.length,
                maxTaskMs: Math.max(0, ...long),
                pointerUpdates:updates.length,
                pointerMaxGapMs:Math.max(0,...updates.slice(1).map((n,i)=>n-updates[i])),
                webglCanvases: document.querySelectorAll('canvas').length,
                glbRequested: performance
                  .getEntriesByType('resource')
                  .some((r) => r.name.includes('atelier.glb')),
              });
            };
            requestAnimationFrame(frame);
          }),
      );
      const end = await metrics();
      results.push({
        stage,
        ...sample,
        mainTaskMs: Math.round((end.TaskDuration - start.TaskDuration) * 1000),
        scriptMs: Math.round((end.ScriptDuration - start.ScriptDuration) * 1000),
      });
    } finally {
      clearInterval(timer);
    }
  }
  if (errors.length) throw Error(errors.join('; '));
  const r = {
    chrome: browser.version(),
    viewport: '1280x720 DPR 1, headed, visible, wake lock',
    results,
  };
  await writeFile(out, JSON.stringify(r, null, 2));
  console.log(JSON.stringify(r, null, 2));
} finally {
  remote?.close();
  await browser.close();
}
