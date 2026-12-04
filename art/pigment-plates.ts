// Original paper-cut objects. Dominant shapes are coloured from the SAME
// teaching entry as the swatch. No colour is inferred from an unrelated image.
import { writeFile } from 'node:fs/promises';
import { pigments, type Hue } from '../shared/pigments.ts';
const p = (d: string, f = 'currentColor') => `<path d="${d}" fill="${f}"/>`,
  e = (x: number, y: number, rx: number, ry: number, f = 'currentColor') =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`,
  l = (d: string, c = '#624e43', w = 3) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const glint = (d: string) => l(d, '#ffffffa6', 3.5),
  stem = l('M80 41Q85 23 75 16') + p('M82 34Q88 13 111 17Q107 35 82 34Z', '#579564');
const shapes: Record<Hue, string> = {
  rouge:
    stem +
    p('M80 41C29 17 24 74 46 101Q60 119 80 109Q107 121 123 92C142 48 112 23 80 41Z') +
    glint('M44 60Q48 46 61 46'),
  bleu:
    p('M16 75H145L122 107Q79 122 39 106Z') +
    l('M79 73V18') +
    p('M74 22L34 68H74Z', '#dbe9e0') +
    p('M84 28L124 68H84Z', '#b7d7eb') +
    glint('M33 83L128 83'),
  jaune:
    Array.from(
      { length: 12 },
      (_, i) => `<g transform="rotate(${30 * i} 80 65)">${l('M80 10V21', 'currentColor', 7)}</g>`,
    ).join('') +
    e(80, 65, 34, 34) +
    glint('M53 61Q55 46 68 41'),
  vert:
    p('M24 100Q28 27 137 17Q135 99 53 110Z') +
    l('M20 116L116 35M50 91L46 66M70 74L102 72', '#285f3b'),
  orange:
    stem +
    e(80, 75, 45, 40) +
    glint('M45 68Q48 51 65 48') +
    e(109, 84, 1.8, 2, '#c47c2d') +
    e(105, 91, 1.6, 2, '#c47c2d'),
  violet:
    stem +
    [
      [56, 51],
      [82, 48],
      [105, 54],
      [64, 70],
      [90, 73],
      [74, 91],
      [87, 99],
      [78, 111],
    ]
      .map(([x, y]) => e(x, y, 15, 15) + e(x - 4, y - 5, 3, 2, '#e5cee4'))
      .join(''),
  rose:
    l('M79 110V65', '#45765c', 5) +
    p('M80 95Q99 72 119 78Q110 97 80 99Z', '#69a574') +
    p('M42 27L64 41L80 14L96 41L119 25Q126 77 81 79Q39 79 42 27Z') +
    glint('M51 48Q53 63 64 66'),
  marron:
    e(46, 38, 19, 19) +
    e(115, 37, 19, 19) +
    e(81, 72, 45, 40) +
    e(81, 87, 22, 16, '#cba078') +
    e(65, 66, 3.5, 5, '#29272b') +
    e(96, 66, 3.5, 5, '#29272b') +
    e(81, 80, 7, 5, '#29272b') +
    l('M81 85v5q4 5 9 1'),
  noir:
    p('M41 82L48 28Q76 16 114 27L121 83Z') +
    p('M44 68Q79 77 118 65L120 80Q83 94 42 80Z', '#82949c') +
    e(80, 87, 65, 13),
  blanc:
    `<g stroke="#8197a0" stroke-width="2.4">${p('M28 93C5 83 14 52 38 54C41 19 85 18 99 45C124 32 139 53 135 64C158 74 144 94 125 96Z')}</g>` +
    l('M38 83q10 6 24 4', '#dae7eb'),
  gris:
    p('M20 88Q25 65 62 42Q103 21 133 62Q158 94 118 102Q69 113 30 101Z') +
    glint('M46 69Q65 47 86 46'),
  turquoise:
    p('M48 65L15 39Q7 66 16 93L49 79Z') +
    p('M60 53L78 25L101 52Z') +
    e(87, 70, 48, 30) +
    p('M60 69q16 -13 31 0q-16 20 -31 0', '#218f92') +
    e(116, 63, 4, 5, '#353c42'),
  beige:
    p(
      'M72 107Q10 79 21 51Q25 41 38 42Q36 24 56 29Q62 14 79 23Q96 12 106 28Q127 23 129 41Q150 44 142 66Q120 91 89 108Z',
    ) + l('M45 49L75 92M78 34L81 87M114 44L89 91', '#af987d', 2),
  'bleu-clair':
    p('M45 98Q46 32 125 15Q135 64 101 74L91 74L94 80Q77 98 45 98Z') +
    l('M29 115L110 34', '#6494ae'),
  'bleu-fonce':
    l('M65 37V29Q80 14 97 29V37', 'currentColor', 6) +
    p('M29 37Q81 31 133 38L138 102Q84 117 25 104Z') +
    l('M31 60Q78 77 132 59', '#6a88b7', 3) +
    e(81, 70, 5, 6, '#e6c78b'),
  'vert-clair': e(80, 69, 44, 43) + glint('M48 60Q51 43 68 38') + e(91, 49, 4, 3, '#7eb554'),
  'vert-fonce':
    p('M71 92H89V117H71Z', '#866042') +
    p('M80 9L114 54L103 52L127 82L112 80L140 102Q84 113 21 102L47 80L33 82L58 52L47 54Z') +
    glint('M61 49l12 -17'),
};
await writeFile(
  'public/atlas/pigments.svg',
  `<svg xmlns="http://www.w3.org/2000/svg">${pigments.map((c) => `<symbol id="${c.id}" viewBox="0 0 160 128"><g color="${c.hex}">${e(80, 116, 49, 4, '#5c665823')}${shapes[c.id]}</g></symbol>`).join('\n')}</svg>`,
);
