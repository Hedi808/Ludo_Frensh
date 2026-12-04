// All regions are closed paths in the same 640 × 420 paper coordinates. They
// serve as colour layers, hit geometry and the final, always-legible ink lines.
export const PAPER_W = 640,
  PAPER_H = 420;
const oval = (x: number, y: number, w: number, h: number) =>
  `M${x - w} ${y}a${w} ${h} 0 1 0 ${2 * w} 0a${w} ${h} 0 1 0 ${-2 * w} 0Z`;
const cloud = (x: number, y: number) =>
  `M${x} ${y}q-34 -6 -25 -33q7 -22 32 -20q11 -42 48 -32q25 5 29 29q38 -10 45 18q14 37 -33 38Z`;
const r = (name: string, d: string) => ({ name, d });
export const templates = {
  maison: {
    name: 'La maison',
    regions: [
      r('Le mur', 'M159 195H475V352Q315 366 159 352Z'),
      r('La cheminée', 'M396 148V60H433V170Z'),
      r('Le toit', 'M117 197L304 54Q312 48 321 54L514 197Q522 206 506 209H127Q109 210 117 197Z'),
      r('La porte', 'M283 355V273Q314 232 346 273V355Z'),
      r('La fenêtre de gauche', 'M189 235H253V298H189Z'),
      r('La fenêtre de droite', 'M379 235H444V298H379Z'),
    ],
    lines: [
      'M221 236V296M190 267H252M411 236V296M380 267H443',
      'M332 307v2',
      'M135 358q177 22 364 0',
    ],
  },
  arbre: {
    name: 'L’arbre',
    regions: [
      r(
        'Le tronc',
        'M258 349Q281 277 268 170L306 187L340 151L364 161Q343 265 382 349Q324 363 258 349Z',
      ),
      r(
        'Le feuillage',
        'M185 244C101 224 127 137 176 129C154 74 232 45 263 70C290 12 372 30 388 72C443 44 497 86 479 136C547 153 520 232 468 239C440 274 394 258 370 242C325 279 283 248 269 242Q220 274 185 244Z',
      ),
      r('La pomme de gauche', oval(206, 151, 25, 26)),
      r('La pomme de droite', oval(416, 175, 26, 27)),
      r('Le sol', 'M181 348Q312 330 452 352Q331 389 181 361Z'),
    ],
    lines: ['M311 316q-5 -29 8 -48', 'M208 130q6 -19 19 -18M416 149q2 -18 17 -18'],
  },
  ciel: {
    name: 'Le soleil et les nuages',
    regions: [
      r('Le soleil', oval(316, 172, 76, 76)),
      r('Le grand nuage', cloud(165, 319)),
      r('Le petit nuage', cloud(404, 278)),
    ],
    lines: [
      'M316 45V66M316 278V299M187 172H211M421 172H444M227 80l16 19M385 245l17 18M407 79l-16 19M225 256l15 -17',
      'M285 182q30 33 61 -1',
      'M286 153v7M349 153v7',
    ],
  },
  papillon: {
    name: 'Le papillon',
    regions: [
      r('L’aile en haut à gauche', 'M314 206C232 43 78 34 98 137Q111 219 309 238Z'),
      r('L’aile en haut à droite', 'M327 206C411 43 562 34 543 137Q529 219 331 238Z'),
      r('L’aile en bas à gauche', 'M308 226C113 168 118 325 196 345Q266 360 316 248Z'),
      r('L’aile en bas à droite', 'M331 226C527 168 521 325 443 345Q373 360 325 248Z'),
      r('Le corps', oval(320, 214, 18, 84)),
      r('La tache de gauche', oval(190, 145, 34, 24)),
      r('La tache de droite', oval(450, 145, 34, 24)),
    ],
    lines: [
      'M314 135q-12 -49 -42 -49M326 135q12 -49 42 -49',
      'M187 291q29 12 57 -18M453 291q-29 12 -57 -18',
    ],
  },
  poisson: {
    name: 'Le poisson',
    regions: [
      r('La queue', 'M204 205L92 125Q72 185 89 287L205 236Z'),
      r('La nageoire du haut', 'M246 153L286 77Q335 86 359 151Z'),
      r('La nageoire du bas', 'M261 267L320 337L362 260Z'),
      r('Le corps', oval(328, 210, 157, 93)),
      r('La nageoire du côté', 'M229 211Q266 161 312 198Q299 256 229 211Z'),
      r('La grande bulle', oval(517, 116, 24, 24)),
    ],
    lines: ['M395 155q-28 47 -5 100', 'M452 223q14 10 27 -5', 'M434 185v3', oval(554, 72, 10, 10)],
  },
  fleur: {
    name: 'La fleur',
    regions: [
      r('La tige', 'M310 205H329L335 355H302Z'),
      r('La feuille de gauche', 'M308 318Q229 325 197 258Q277 246 308 318Z'),
      r('La feuille de droite', 'M328 302Q345 228 421 231Q412 303 328 302Z'),
      r(
        'Les pétales',
        'M320 84C353 15 422 47 401 108C472 93 481 177 421 193C453 254 377 288 343 234C312 307 240 266 255 213C183 227 166 144 229 126C202 64 282 32 320 84Z',
      ),
      r('Le cœur', oval(324, 160, 53, 49)),
    ],
    lines: ['M211 357q100 18 213 0', 'M299 159q24 26 51 -1'],
  },
  voiture: {
    name: 'La voiture',
    regions: [
      r(
        'La carrosserie',
        'M94 246Q97 211 164 204L227 121Q239 108 270 107H371Q403 110 452 188Q515 193 540 225L552 283Q544 303 502 304H135Q80 301 87 270Z',
      ),
      r('La vitre de gauche', 'M200 199L245 137H300V199Z'),
      r('La vitre de droite', 'M322 137H370Q393 146 424 197H322Z'),
      r('La roue de gauche', oval(196, 295, 45, 45)),
      r('La roue de droite', oval(456, 295, 45, 45)),
      r('Le phare', 'M500 219Q534 217 537 247H501Z'),
    ],
    lines: [
      oval(196, 295, 18, 18),
      oval(456, 295, 18, 18),
      'M328 213v59M339 218h20M110 346q201 12 410 0',
    ],
  },
  chat: {
    name: 'Le chat',
    regions: [
      r('La queue', 'M381 311Q487 313 461 230C451 191 486 180 501 217Q558 350 390 353Z'),
      r('Le corps', oval(318, 275, 94, 84)),
      r(
        'La tête',
        'M218 157L211 56Q251 60 285 99Q313 89 348 99Q382 63 423 52L418 161C452 267 195 272 218 157Z',
      ),
      r('Le museau', oval(319, 198, 42, 26)),
      r('La patte de gauche', oval(262, 344, 36, 21)),
      r('La patte de droite', oval(374, 344, 36, 21)),
    ],
    lines: [
      'M241 94l22 17M393 90l-22 20M266 160q13 -15 26 0M349 160q13 -15 26 0M306 186h26l-13 11Z M319 198v8',
      'M256 192l-61 -13M255 205l-66 8M380 192l61 -14M380 205l69 8',
    ],
  },
} as const;
export type TemplateId = keyof typeof templates;
export const templateIds = Object.keys(templates) as TemplateId[];
export const isTemplate = (s: unknown): s is TemplateId =>
  typeof s === 'string' && Object.hasOwn(templates, s);
