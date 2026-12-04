// Same observer/workloads for both revisions. Run against a production server.
import { chromium } from '@playwright/test';
import { io } from 'socket.io-client';
import { writeFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
const [origin, output, workload, onlyQuality] = process.argv.slice(2);
const fourPots = workload === 'four-pot',
  easel = workload === 'easel' || fourPots,
  pointerMode = easel ? undefined : workload;
if (pointerMode && !['pad', 'aim'].includes(pointerMode))
  throw Error('Optional workload: pad | aim | easel | four-pot');
if (onlyQuality && (!easel || !['low', 'balanced', 'high'].includes(onlyQuality)))
  throw Error('Optional easel follow-up preset: low | balanced | high');
if (!origin || !output) throw Error('Usage: node scripts/measure-performance.mjs URL report.json');
// A throttled/occluded window can submit at ~1 Hz even on a fast GPU. Run both
// revisions under the same foreground conditions and keep the evidence for
// every window, including any that changed resolution or lost visibility.
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: [
    '--disable-features=CalculateNativeWinOcclusion',
    '--disable-backgrounding-occluded-windows',
  ],
});
const report = {
  browser: browser.version(),
  viewport: [1280, 720],
  seconds: 12,
  warmupSeconds: 3,
  repetitions: 2,
  pointerMode,
  ...(easel ? { workload: `${fourPots?'Four original pots':'Expanded easel'}: change well and repaint every 2.05 s` } : {}),
  conditions:
    'Headed, DOM focus emulation, screen wake lock, native occlusion disabled, DPR 1. Every sampled buffer and visibility edge checked.',
  samples: [],
};
try {
  for (const [quality, hz] of [
    ['balanced', 40],
    ['high', 60],
    ['low', 22],
  ]) {
    if (pointerMode && quality !== 'balanced') continue;
    if (onlyQuality && quality !== onlyQuality) continue;
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    const p = await ctx.newPage();
    if (easel) await p.addInitScript(() => {
      if (!PerformanceObserver.supportedEntryTypes.includes('longtask')) return;
      window.easelTasks = [];
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) window.easelTasks.push({at:e.startTime, ms:e.duration});
      }).observe({type:'longtask'});
    });
    await p.addInitScript((q) => {
      localStorage.setItem('lf:graphics:v2', q);
      window.hiddenEdges = 0;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) window.hiddenEdges++;
      });
      // Time actual visible framebuffer clears, not the monitor's rAF heartbeat.
      const proto = WebGL2RenderingContext.prototype,
        b = proto.bindFramebuffer,
        c = proto.clear,
        draw = new WeakMap();
      proto.bindFramebuffer = function (target, fb) {
        if (target !== this.READ_FRAMEBUFFER) draw.set(this, fb);
        return b.call(this, target, fb);
      };
      proto.clear = function (mask) {
        if (
          window.frameTimes &&
          !draw.get(this) &&
          mask & this.COLOR_BUFFER_BIT &&
          this.canvas.dataset?.studio === 'live'
        ) {
          window.frameTimes.push(performance.now());
          const w = this.drawingBufferWidth,
            h = this.drawingBufferHeight;
          if (w !== window.lastWidth || h !== window.lastHeight) {
            window.buffers.add(`${w}x${h}`);
            window.lastWidth = w;
            window.lastHeight = h;
          }
        }
        return c.call(this, mask);
      };
    }, quality);
    await p.goto(origin + '/?motionProfile=1');
    await p.getByRole('button',{name:'Les couleurs',exact:true}).click();
    await p.getByRole('button',{name:'Chevalet de Ludo',exact:true}).click();
    await p.locator('canvas[data-studio=live]').waitFor();
    await p.bringToFront();
    const load = await p.evaluate(
      () => performance.getEntriesByName('lf-studio-live')[0].startTime,
    );
    await p.locator('.pair-btn').click();
    const link = await p.getByRole('link', { name: 'Ouvrir' }).getAttribute('href');
    const phone = io(origin, { transports: ['websocket'], forceNew: true });
    const ok = await phone
      .timeout(5000)
      .emitWithAck('room:join', { role: 'teacher', code: new URL(link).searchParams.get('code') });
    if (!ok.ok) throw Error('QA pairing failed');
    await p.getByRole('dialog').waitFor({ state: 'hidden' });
    const send = (type, extra = {}) => phone.emit('command', { type, ...extra });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Performance.enable');
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await p.evaluate(async () => {
      window.displayLock = await navigator.wakeLock.request('screen');
    });
    const metrics = async () =>
      Object.fromEntries(
        (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
      );
    for (const task of easel ? ['paint'] : pointerMode
      ? ['pointer']
      : quality === 'balanced'
        ? ['idle', 'speech', 'paint', 'reward', 'pointer']
        : ['idle', 'paint']) {
      await p.bringToFront();
      send('jump', { step: task === 'paint' || task === 'speech' ? 3 : 0 });
      if (task === 'paint') {
        send('demo');
        send('swatch', { color: 'jaune' });
      }
      let wells;
      if (easel) {
        await p.locator('.stage[data-activity="paint"]').waitFor();
        wells = await p.locator(fourPots ? '.swatch[data-color]' : '.easel-desk [data-easel-ink]').evaluateAll((els) =>
          els.map((el) => el.dataset.easelInk ?? el.dataset.color),
        );
        if (wells.length !== (fourPots ? 4 : 17)) throw Error('Unexpected paint box');
      }
      let i = 0;
      const action = () => {
        if (task === 'speech') send('pronounce');
        if (task === 'paint') {
          if (wells) send('swatch', { color: wells[(i++ * 5) % wells.length] });
          send('applyPaint');
        }
        if (task === 'reward') send('celebrate');
        if (task === 'pointer') {
          const a = i++ * 0.11;
          if (pointerMode) {
            const point = (t) => ({
              x: 0.5 + 0.31 * Math.sin(t),
              y: 0.5 + 0.2 * Math.sin(t * 0.65),
            });
            const from = point(a),
              to = point(a + 0.11);
            if (pointerMode === 'aim') phone.volatile.emit('pointer:aim', to);
            else phone.volatile.emit('pointer:move', { x: to.x - from.x, y: to.y - from.y });
            return;
          }
          phone.volatile.emit('pointer:move', {
            x: 0.31 * (Math.sin(a + 0.11) - Math.sin(a)),
            y: 0.003 * Math.cos(a),
          });
        }
      };
      action();
      const id = setInterval(
        action,
        { idle: 5000, speech: 900, paint: 2050, reward: 1800, pointer: pointerMode ? 34 : 40 }[
          task
        ],
      );
      try {
        await wait(3000);
        for (let rep = 1; rep <= 2; rep++) {
          const start = await metrics();
          const poseStart = await p.evaluate(() => {
            const c = document.querySelector('canvas[data-studio]');
            if (document.hidden || window.displayLock.released)
              throw Error('Benchmark display is not active.');
            window.hiddenEdges = 0;
            window.buffers = new Set([`${c.width}x${c.height}`]);
            window.lastWidth = c.width;
            window.lastHeight = c.height;
            window.frameTimes = [];
            return JSON.parse(c.dataset.stats);
          });
          await wait(12000);
          const sample = await p.evaluate(
            ({ hz, rep }) => {
              const a = window.frameTimes;
              window.frameTimes = null;
              if (a.length < 3) throw Error('No rendered frames');
              const c = document.querySelector('canvas[data-studio]');
              const d = a
                .slice(1)
                .map((v, i) => v - a[i])
                .sort((a, b) => a - b);
              const ms = a.at(-1) - a[0],
                budget = 1000 / hz,
                round = (x) => +x.toFixed(2),
                stats = JSON.parse(c.dataset.stats);
              return {
                rep,
                frames: a.length,
                elapsedMs: round(ms),
                fps: round((d.length * 1000) / ms),
                p50Ms: round(d[Math.floor(d.length * 0.5)]),
                p95Ms: round(d[Math.floor(d.length * 0.95)]),
                 maxMs: round(d.at(-1)),
                ...(window.easelTasks ? {mainThreadLongTasks:window.easelTasks.filter(t=>t.at>=a[0] && t.at<=a.at(-1)).map(t=>round(t.ms))} : {}),
                hiddenEdges: window.hiddenEdges,
                visible: !document.hidden && !window.displayLock.released,
                sampledBuffers: [...new Set([...window.buffers, `${c.width}x${c.height}`])],
                lateIntervals: d.filter((v) => v > budget * 1.5).length,
                missedSlots: d.reduce((n, v) => n + Math.max(0, Math.round(v / budget) - 1), 0),
                buffer: [c.width, c.height],
                calls: stats.calls,
                triangles: stats.triangles,
                gpu: c.dataset.gpu,
                poseEndMs: stats.poseMs,
                poseFrames: stats.frames,
              };
            },
            { hz, rep },
          );
          const end = await metrics();
          const poseMeanMs =
            sample.poseEndMs == null
              ? null
              : +(
                  (sample.poseEndMs - poseStart.poseMs) /
                  (sample.poseFrames - poseStart.frames)
                ).toFixed(4);
          delete sample.poseEndMs;
          delete sample.poseFrames;
          report.samples.push({
            quality,
            task,
            comparable:
              sample.visible &&
              !sample.hiddenEdges &&
              sample.sampledBuffers.join(',') === (quality === 'low' ? '1088x612' : '1280x720'),
            liveLoadMs: Math.round(load),
            ...sample,
            poseMeanMs,
            mainTaskMs: Math.round((end.TaskDuration - start.TaskDuration) * 1000),
            scriptMs: Math.round((end.ScriptDuration - start.ScriptDuration) * 1000),
          });
        }
      } finally {
        clearInterval(id);
      }
    }
    phone.disconnect();
    await ctx.close();
  }
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser.close();
}
console.log(`${report.samples.length} measured windows written to ${output}`);
if (report.samples.some((s) => !s.comparable))
  throw Error(
    'Some windows lost the display or changed buffer; inspect the report before comparing.',
  );
