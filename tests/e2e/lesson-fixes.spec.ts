import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { subjects, type Book } from '../../shared/subjects';
import { animals } from '../../shared/animals';
import { meter } from './audioProbe';
import { observe } from './console';

const folder = join(tmpdir(), 'opencode', 'lf-lesson-fixes');
const btn = (p: Page, n: string) => p.getByRole('button', { name: n, exact: true });
const heading = (p: Page) => p.locator('.atlas-copy h1');
async function discover(p: Page, id: Book) {
  await btn(p, subjects[id].title).click();
  await btn(p, 'Découvrir').click();
}
async function shot(p: Page, name: string) {
  await mkdir(folder, { recursive: true });
  await p.screenshot({
    path: join(folder, name + '.webp'),
    type: 'webp',
    quality: 90,
    scale: 'css',
    animations: 'disabled',
  });
}

// Match the visible, composited pixels against the opaque parts of the decoded
// local portrait, including the letterboxing implied by object-fit: contain.
async function paintedPortrait(p: Page) {
  const hero = p.locator('.question-sample img');
  const png = await hero.screenshot({ type: 'png', scale: 'css', animations: 'disabled' });
  return hero.evaluate(async (el, base64) => {
    const source = el as HTMLImageElement,
      seen = new Image();
    seen.src = 'data:image/png;base64,' + base64;
    await seen.decode();
    const w = seen.naturalWidth,
      h = seen.naturalHeight,
      canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(seen, 0, 0);
    const actual = ctx.getImageData(0, 0, w, h).data;
    ctx.clearRect(0, 0, w, h);
    const k = Math.min(w / source.naturalWidth, h / source.naturalHeight),
      iw = source.naturalWidth * k,
      ih = source.naturalHeight * k;
    ctx.drawImage(source, (w - iw) / 2, (h - ih) / 2, iw, ih);
    const reference = ctx.getImageData(0, 0, w, h).data;
    let opaque = 0,
      match = 0;
    for (let i = 0; i < reference.length; i += 16) {
      if (reference[i + 3] < 250) continue;
      opaque++;
      if (Math.max(...[0, 1, 2].map((c) => Math.abs(actual[i + c] - reference[i + c]))) < 24)
        match++;
    }
    return opaque > 100 ? match / opaque : 0;
  }, png.toString('base64'));
}

test('alphabet: the French speech service gets exactly one single-name utterance on entry, next, previous and each intentional replay; rerender and rejoin are silent', async ({
  page,
}) => {
  // Exercise the production cue subscriber and the real mixer up to its system
  // speech boundary. Count calls to speak(), not fetches (recordings are cached).
  const calls: string[] = [],
    cues: string[] = [];
  await page.exposeFunction('recordLetter', (text: string, lang: string) =>
    calls.push(`${lang}:${text}`),
  );
  await page.addInitScript(() => {
    const voice = { lang: 'fr-FR', localService: true };
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [voice],
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          void (
            window as unknown as { recordLetter: (s: string, l: string) => Promise<void> }
          ).recordLetter(u.text, u.lang);
          u.onstart?.call(u, new Event('start') as SpeechSynthesisEvent);
          queueMicrotask(() => u.onend?.call(u, new Event('end') as SpeechSynthesisEvent));
        },
      },
    });
  });
  await page.route('**/audio/atlas/alphabet-mot-*.mp3', (r) =>
    r.fulfill({ status: 200, contentType: 'audio/mpeg', body: 'undecodable' }),
  );
  page.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const s = String(payload);
      if (!s.startsWith('42["cue",')) return;
      const c = JSON.parse(s.slice(2))[1];
      if (c.kind === 'voice' && c.clip.startsWith('atlas/alphabet-mot-')) cues.push(c.clip);
    }),
  );
  const expected: string[] = [],
    expectedCues: string[] = [];
  async function announced(i: number) {
    const l = subjects.alphabet.entries[i];
    await expect(heading(page)).toHaveText(`${l.uppercase} ${l.lowercase}`);
    expected.push('fr-FR:' + l.spokenText);
    expectedCues.push(`atlas/alphabet-mot-${i}`);
    await expect.poll(() => calls).toEqual(expected);
    expect(cues).toEqual(expectedCues);
  }
  await page.goto('/');
  await discover(page, 'alphabet');
  await announced(0);
  await btn(page, 'Suivant').click();
  await announced(1);
  await btn(page, 'Précédent').click();
  await announced(0);
  await btn(page, 'Réglages de l’atelier').click();
  await btn(page, 'Fermer').click();
  await btn(page, 'Couper le son').click();
  await btn(page, 'Rétablir le son').click();
  await page.reload();
  await expect(btn(page, 'Écouter Ludo')).toBeEnabled();
  await expect(heading(page)).toHaveText('A a');
  expect(calls).toEqual(expected);
  expect(cues).toEqual(expectedCues);
  for (let i = 0; i < 2; i++) {
    await btn(page, 'Écouter Ludo').click();
    await announced(0);
  }
  for (let i = 1; i < 26; i++) {
    await btn(page, 'Suivant').click();
    await announced(i);
  }
  expect(calls.slice(-4)).toEqual(['fr-FR:double vé', 'fr-FR:ixe', 'fr-FR:i grec', 'fr-FR:zède']);
});

test('alphabet: the local letter take produces audio and the visual example remains on the same page during replay', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await meter(page);
  await page.goto('/');
  await discover(page, 'alphabet');
  await expect(heading(page)).toHaveText('A a');
  await expect(page.getByText('A comme un avion.', { exact: true })).toBeVisible();
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
  await page.evaluate(() => document.fonts.ready);
  await shot(page, 'alphabet-A');
  for (let i = 1; i <= 22; i++) await btn(page, 'Suivant').click();
  await expect(heading(page)).toHaveText('W w');
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
  await btn(page, 'Écouter Ludo').click();
  await expect(page.locator('.classroom')).toHaveAttribute(
    'data-speaking',
    'atlas/alphabet-mot-22',
  );
  await expect.poll(() => page.evaluate(() => window.probe.signals().rms)).toBeGreaterThan(0.005);
  await shot(page, 'alphabet-W-speaking');
  await expect(heading(page)).toHaveText('W w');
});

// Inspect the actual artwork and all answer boxes, not just the allocated sample
// wrapper: the old SVG extended 261px below its otherwise well-positioned wrapper.
async function checkLayout(p: Page) {
  await expect
    .poll(() =>
      p.locator('.atlas-page').evaluate((page) => {
        const errors: string[] = [],
          tray = page.querySelector('.answer-tray')!,
          slot = page.querySelector('.question-sample');
        const contains = (a: DOMRect, b: DOMRect) =>
          b.left >= a.left - 1 &&
          b.right <= a.right + 1 &&
          b.top >= a.top - 1 &&
          b.bottom <= a.bottom + 1;
        const sheet = page.getBoundingClientRect(),
          choices = tray.getBoundingClientRect();
        if (
          !contains(new DOMRect(0, 0, innerWidth, innerHeight), sheet) ||
          !contains(sheet, choices)
        )
          errors.push('page/answers clipped');
        if (slot) {
          const r = slot.getBoundingClientRect();
          if (!contains(sheet, r) || r.bottom + 4 > choices.top || r.height < 110)
            errors.push('clue/answer tracks');
          for (const el of slot.querySelectorAll('svg,img,strong,.count-orchard')) {
            const art = el.getBoundingClientRect();
            if (!contains(r, art) || art.height < 1 || art.width < 1)
              errors.push('clue outside track: ' + el.tagName);
            if (el instanceof SVGSVGElement) {
              const m = el.getScreenCTM();
              if (!m || Math.abs(m.a - m.d) > 0.01) errors.push('stretched SVG');
            }
            if (
              el instanceof HTMLImageElement &&
              (!el.complete || !el.naturalWidth || getComputedStyle(el).objectFit !== 'contain')
            )
              errors.push('unloaded/stretched portrait');
          }
          for (const x of [0.25, 0.5, 0.75])
            for (const y of [0.2, 0.5, 0.8])
              if (
                !slot.contains(
                  document.elementFromPoint(r.left + r.width * x, r.top + r.height * y),
                )
              )
                errors.push('clue covered');
        }
        for (const button of tray.querySelectorAll('button')) {
          const r = button.getBoundingClientRect();
          if (
            !contains(choices, r) ||
            r.height < 44 ||
            r.width < 44 ||
            !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
            errors.push('choice clipped/covered');
          for (const pic of button.querySelectorAll('svg,img')) {
            if (!contains(r, pic.getBoundingClientRect()))
              errors.push('picture spills outside its choice');
          }
        }
        if (
          document.documentElement.scrollWidth > innerWidth ||
          document.documentElement.scrollHeight > innerHeight
        )
          errors.push('overflow');
        return errors;
      }),
    )
    .toEqual([]);
}

const practice: [Book, string][] = [
  ['saisons', 'Trouver'],
  ['saisons', 'Associer'],
  ['formes', 'Associer'],
  ['nombres', 'Trouver'],
  ['nombres', 'Associer'],
  ['alphabet', 'Associer'],
  ['corps', 'Associer'],
  ['animaux', 'Associer'],
  ['animaux', 'Trouver'],
  ['fruits', 'Associer'],
];
for (const quality of ['low', 'balanced', 'high', 'illustrated'])
  test(`guessing layouts: ${quality}, three projector resolutions, windowed and native fullscreen`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await page.addInitScript((q) => localStorage.setItem('lf:graphics:v2', q), quality);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    for (const [id, mode] of practice) {
      await discover(page, id);
      await btn(page, mode).click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-phase', 'practice');
      for (const [width, height] of [
        [1280, 720],
        [1366, 768],
        [1920, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        for (const full of [false, true]) {
          if (full) await btn(page, 'Plein écran').click();
          await expect
            .poll(() =>
              page.evaluate(() => [innerWidth, innerHeight, !!document.fullscreenElement]),
            )
            .toEqual([width, height, full]);
          await checkLayout(page);
          if (
            quality === 'balanced' &&
            id === 'saisons' &&
            mode === 'Trouver' &&
            width === 1280 &&
            !full
          )
            await shot(page, 'question-saison');
          if (full) await btn(page, 'Quitter le plein écran').click();
        }
      }
      await btn(page, 'Retour à l’accueil').click();
    }
    expect(await page.locator('canvas').count()).toBe(0);
  });

test('animal clues and picture choices use the ten matching decoded illustrations; switching targets, retry and correct feedback keep the picture in place', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const issues: string[] = [];
  observe(page, issues);
  await page.goto('/');
  await discover(page, 'animaux');
  for (const mode of ['Trouver', 'Associer']) {
    await btn(page, mode).click();
    const seen = new Set();
    for (let i = 0; i < animals.length; i++) {
      await expect(page.locator('.book-folio span')).toHaveText(`${i + 1} / 10`);
      const prompt = await heading(page).innerText(),
        a = animals.find(
          (a) => prompt === (mode === 'Trouver' ? `Où est ${a.word} ?` : `${a.clue} Qui suis-je ?`),
        );
      expect(a).toBeDefined();
      seen.add(a!.id);
      const hero = page.locator('.question-sample img');
      await expect(hero).toHaveAttribute('src', a!.image);
      await expect(hero).toHaveAttribute('alt', a!.alt);
      expect(
        await hero.evaluate(async (el) => {
          const im = el as HTMLImageElement;
          await im.decode();
          return [im.naturalWidth, im.naturalHeight];
        }),
      ).toEqual([160, 128]);
      await checkLayout(page);
      if (mode === 'Associer') {
        expect(await paintedPortrait(page)).toBeGreaterThan(0.94);
        await shot(page, 'animal-' + a!.id);
      } else
        for (const button of await page.locator('.atlas-answer').all()) {
          const label = await button.getAttribute('aria-label'),
            entry = animals.find((x) => x.word === label)!;
          await expect(button.locator('img')).toHaveAttribute('src', entry.image);
          await expect(button.locator('img')).toHaveAttribute('alt', entry.alt);
          await button.locator('img').evaluate((el) => (el as HTMLImageElement).decode());
        }
      await page.locator(`.atlas-answer:not([aria-label="${a!.word}"])`).first().click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'retry');
      await btn(page, a!.word).click();
      await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
      await expect(hero).toHaveAttribute('src', a!.image);
      if (i < 9) await btn(page, 'Suivant').click();
    }
    expect(seen.size).toBe(10);
  }
  expect(issues).toEqual([]);
});

test('a missing animal image and delayed failed voice cannot resurrect the previous picture or speech; the game also works without WebGL', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      n: string,
      ...args: unknown[]
    ) {
      return n.startsWith('webgl') ? null : Reflect.apply(get, this, [n, ...args]);
    } as typeof get;
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ lang: 'fr-FR', localService: true }],
        speak: () => (document.body.dataset.staleVoice = 'true'),
        cancel() {},
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class {} });
  });
  await page.route('**/atlas/animals/chat.svg', (r) => r.fulfill({ status: 404, body: 'absent' }));
  let release!: () => void,
    held = new Promise<void>((ok) => {
      release = ok;
    });
  await page.route('**/audio/atlas/animaux-mot-0.mp3', async (r) => {
    await held;
    await r.fulfill({ contentType: 'audio/mpeg', body: 'broken' });
  });
  await page.goto('/');
  const requested = page.waitForRequest('**/audio/atlas/animaux-mot-0.mp3');
  await discover(page, 'animaux');
  await requested;
  await expect(page.getByText('Illustration indisponible.')).toBeVisible();
  await btn(page, 'Suivant').click();
  await expect(heading(page)).toHaveText('le chien');
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', 'atlas/animaux-mot-1');
  const delivered = page.waitForResponse('**/audio/atlas/animaux-mot-0.mp3');
  release();
  await (await delivered).finished();
  await expect(page.locator('.discovery-object img')).toHaveAttribute(
    'src',
    '/atlas/animals/chien.svg',
  );
  await expect(page.locator('.classroom')).toHaveAttribute('data-speaking', '');
  expect(await page.locator('body').getAttribute('data-stale-voice')).toBeNull();
  async function catRound(mode: string, prompt: string) {
    await btn(page, mode).click();
    await expect(btn(page, mode)).toHaveAttribute('aria-pressed', 'true');
    for (let i = 0; i < 10; i++) {
      await expect(page.locator('.book-folio span')).toHaveText(`${i + 1} / 10`);
      if ((await heading(page).innerText()) === prompt) return;
      if (i < 9) await btn(page, 'Suivant').click();
    }
    throw Error(`No cat question in ${mode}`);
  }
  await catRound('Associer', 'Je miaule et je ronronne. Qui suis-je ?');
  await expect(page.locator('.question-sample')).toHaveText('Illustration indisponible.');
  await btn(page, 'le chat').click();
  await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
  await catRound('Trouver', 'Où est le chat ?');
  await expect(btn(page, 'le chat')).toHaveText('le chat');
  await btn(page, 'le chat').click();
  await expect(page.locator('.atlas-lesson')).toHaveAttribute('data-result', 'correct');
});
