// node --import tsx art/export-animals.ts (after art/atlas-pictures.mjs).
// Export the exact local atlas drawings, with their paints, as standalone images.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { animals } from '../shared/animals.ts';
const root = new URL('../public/', import.meta.url),
  sprite = await readFile(new URL('atlas/pictures.svg', root), 'utf8');
const defs = sprite.match(/<defs>[\s\S]*?<\/defs>/)?.[0];
const symbols = new Map(
  Array.from(
    sprite.matchAll(/<symbol id="([^"]+)" viewBox="0 0 160 128">([\s\S]*?)<\/symbol>/g),
    (m) => [m[1], m[2]],
  ),
);
await mkdir(new URL('atlas/animals/', root), { recursive: true });
for (const a of animals) {
  const drawing = symbols.get(a.id);
  if (!defs || !drawing) throw Error(`Missing original portrait: ${a.id}`);
  await writeFile(
    new URL(a.image.slice(1), root),
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="128" viewBox="0 0 160 128"><title>${a.word}</title>${defs}${drawing}</svg>\n`,
  );
}
