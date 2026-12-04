// Record this disposable classroom tab and its digital mixer into ONE stream.
// No microphone, system audio, other tabs, desktop or pairing dialog.
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
const [origin = 'http://localhost:5185', out = 'docs/review/phase3/speech-and-stroke.webm'] =
  process.argv.slice(2);
const title = `LudoFrench review ${process.pid}`;
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: [`--auto-select-tab-capture-source-by-title=${title}`, '--auto-accept-this-tab-capture'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (...args) {
      if (!window.reviewOutput && args[0] instanceof AudioDestinationNode) {
        window.reviewOutput = this.context.createMediaStreamDestination();
        connect.call(this, window.reviewOutput);
        window.reviewMeter = this.context.createAnalyser();
        window.reviewMeter.fftSize = 1024;
        connect.call(this, window.reviewMeter);
      }
      return connect.apply(this, args);
    };
  });
  await p.goto(origin);
  await p.getByRole('button',{name:'Les couleurs',exact:true}).click();
  await p.getByRole('button',{name:'Chevalet de Ludo',exact:true}).click();
  await p.locator('canvas[data-studio=live]').waitFor();
  await p.bringToFront();
  await p.evaluate((name) => {
    document.title = name;
    window.addEventListener(
      'click',
      async () => {
        try {
          const tab = await navigator.mediaDevices.getDisplayMedia({
            video: { displaySurface: 'browser', frameRate: { ideal: 30, max: 30 } },
            audio: false,
            preferCurrentTab: true,
            selfBrowserSurface: 'include',
            monitorTypeSurfaces: 'exclude',
            surfaceSwitching: 'exclude',
          });
          const track = tab.getVideoTracks()[0];
          if (track.getSettings().displaySurface !== 'browser' || !window.reviewOutput) {
            tab.getTracks().forEach((t) => t.stop());
            throw Error('A classroom tab and unlocked output are required.');
          }
          const media = new MediaStream([track, ...window.reviewOutput.stream.getAudioTracks()]);
          const recorder = new MediaRecorder(media, {
            mimeType: 'video/webm;codecs=vp9,opus',
            videoBitsPerSecond: 2600000,
          });
          const chunks = [];
          recorder.ondataavailable = (e) => chunks.push(e.data);
          window.finishMovie = () =>
            new Promise((resolve, reject) => {
              recorder.onerror = reject;
              recorder.onstop = async () => {
                try {
                  const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
                  let text = '';
                  for (let i = 0; i < bytes.length; i += 8192)
                    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
                  resolve(btoa(text));
                } catch (e) {
                  reject(e);
                } finally {
                  media.getTracks().forEach((t) => t.stop());
                }
              };
              recorder.stop();
            });
          recorder.start();
        } catch (e) {
          window.reviewFailure = String(e);
        }
      },
      { once: true },
    );
  }, title);
  // The painted slate text intentionally passes pointer events to the scene.
  await p.locator('canvas[data-studio=live]').click({ position: { x: 170, y: 180 } });
  await p.waitForFunction(() => window.reviewFailure || window.finishMovie, undefined, {
    timeout: 15000,
  });
  const error = await p.evaluate(() => window.reviewFailure);
  if (error) throw Error(error);
  const b = (name) => p.getByRole('button', { name, exact: true });
  const speech = (clip) =>
    p.waitForFunction((id) => document.querySelector('.classroom').dataset.speaking === id, clip);
  await p.evaluate(() => {
    const start = performance.now(),
      pcm = new Float32Array(window.reviewMeter.fftSize),
      canvas = document.querySelector('canvas[data-studio]');
    window.tracing = true;
    window.greetingTrace = [];
    function sample() {
      if (!window.tracing) return;
      window.reviewMeter.getFloatTimeDomainData(pcm);
      let energy = 0;
      for (const v of pcm) energy += v * v;
      window.greetingTrace.push([
        Math.round(performance.now() - start),
        +Math.sqrt(energy / pcm.length).toFixed(5),
        Number(canvas.dataset.jaw) / 100,
      ]);
      requestAnimationFrame(sample);
    }
    sample();
  });
  await b('Écouter Ludo').click();
  await speech('intro');
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.jaw > 30);
  await speech('');
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.jaw < 2);
  const samples = await p.evaluate(() => {
    window.tracing = false;
    return window.greetingTrace;
  });
  await b('Commencer').click();
  await b('Peindre').click();
  await p.getByTestId('swatch-rouge').click();
  await speech('rouge');
  await speech('');
  await b('Peindre').click();
  await p.waitForFunction(() => document.querySelector('canvas').dataset.paint === '100');
  await p.waitForTimeout(450); // Include the brush lift and the decay of the completion note.
  await writeFile(out, Buffer.from(await p.evaluate(() => window.finishMovie()), 'base64'));
  const ranked = [...samples].sort((a, b) => a[1] - b[1]),
    quarter = Math.floor(ranked.length / 4),
    meanJaw = (xs) => +(xs.reduce((n, x) => n + x[2], 0) / xs.length).toFixed(3);
  const trace = {
    clip: 'intro',
    columns: [
      'tMs (local visual-review clock)',
      'digital-output RMS (1024 samples)',
      'jaw fraction (rounded to 0.01)',
    ],
    windowCount: samples.length,
    firstRmsAbove008Ms: samples.find((x) => x[1] > 0.008)?.[0],
    firstJawAbove05Ms: samples.find((x) => x[2] > 0.05)?.[0],
    meanJawQuietestQuarter: meanJaw(ranked.slice(0, quarter)),
    meanJawLoudestQuarter: meanJaw(ranked.slice(-quarter)),
    samples,
  };
  await writeFile(join(dirname(out), 'speech-trace.json'), JSON.stringify(trace) + '\n');
  console.log(`Recorded the classroom picture and digital audio together: ${out}`);
} finally {
  await browser.close();
}
