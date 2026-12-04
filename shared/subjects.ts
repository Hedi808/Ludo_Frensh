import { alphabet, type LetterEntry } from './alphabet.ts';
import { animals, type Animal } from './animals.ts';
import { pigments, type Pigment } from './pigments.ts';

export const subjectIds = [
  'alphabet',
  'nombres',
  'couleurs',
  'animaux',
  'formes',
  'fruits',
  'jours',
  'saisons',
  'corps',
] as const;
export type Subject = (typeof subjectIds)[number];
export type Book = Subject;
export type Place = Subject | 'accueil';
export const isSubject = (s: unknown): s is Subject => subjectIds.includes(s as Subject);
export interface Entry {
  word: string;
  art: string;
  detail: string;
  clue?: string;
  object?: string;
}
export interface Chapter<E extends Entry = Entry> {
  title: string;
  intro: string;
  tint: string;
  entries: readonly E[];
}
const word = (
  word: string,
  art: string,
  detail: string,
  clue?: string,
  object?: string,
): Entry => ({ word, art, detail, clue, object });
type Registry = Record<Exclude<Subject, 'alphabet' | 'animaux' | 'couleurs'>, Chapter> & {
  couleurs: Chapter<Pigment>;
  alphabet: Chapter<LetterEntry>;
  animaux: Chapter<Animal>;
};
export const subjects: Registry = {
  alphabet: {
    title: 'L’alphabet',
    tint: '#f4d8a4',
    intro: 'De A à Z, chaque lettre ouvre une petite histoire.',
    entries: alphabet,
  },
  nombres: {
    title: 'Les nombres',
    tint: '#c5dfeb',
    intro: 'Comptons ensemble, une pomme après l’autre, de un à dix.',
    entries: ['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'].map(
      (n, i) => word(n, 'pomme', i ? `${i + 1} pommes à compter.` : 'Une seule pomme à compter.'),
    ),
  },
  couleurs: {
    title: 'Les couleurs',
    tint: '#f0d1bd',
    intro: 'Ouvrons le nuancier. Quelle couleur vois-tu ?',
    entries: pigments,
  },
  animaux: {
    title: 'Les animaux',
    tint: '#d7e5ba',
    intro: 'Écoute les indices et retrouve les animaux de notre imagier.',
    entries: animals,
  },
  formes: {
    title: 'Les formes',
    tint: '#d8d2ed',
    intro: 'Cherchons les formes cachées dans les objets de la classe.',
    entries: [
      word(
        'le cercle',
        'cercle',
        'Le cadran de cette horloge est rond.',
        'Quelle forme dessine le contour de cette horloge ?',
        'horloge',
      ),
      word(
        'le carré',
        'carre',
        'Ce carreau a quatre côtés égaux.',
        'Quelle est la forme de ce carreau ?',
        'carreau',
      ),
      word(
        'le triangle',
        'triangle',
        'Ce fanion a trois côtés.',
        'Quelle est la forme de ce fanion ?',
        'fanion',
      ),
      word(
        'le rectangle',
        'rectangle',
        'Cette porte est plus haute que large.',
        'Quelle est la forme de cette porte ?',
        'porte',
      ),
      word(
        'l’étoile',
        'etoile',
        'La baguette porte une étoile à cinq branches.',
        'Quelle forme décore la baguette ?',
        'baguette',
      ),
      word(
        'le cœur',
        'coeur',
        'Ce médaillon a la forme d’un cœur.',
        'Quelle forme a ce médaillon ?',
        'medaillon',
      ),
    ],
  },
  fruits: {
    title: 'Les fruits',
    tint: '#f7d8b9',
    intro: 'Ouvrons notre panier de fruits. Quelles couleurs vois-tu ?',
    entries: [
      word(
        'la pomme',
        'pomme',
        'Notre pomme est rouge.',
        'Sur nos images, quel fruit rouge a une queue et une feuille ?',
      ),
      word(
        'la banane',
        'banane',
        'La banane est longue et jaune.',
        'Quel fruit jaune est long et courbé ?',
      ),
      word(
        'l’orange',
        'orange',
        'L’écorce de notre orange est orange.',
        'Quel fruit rond a une écorce orange ?',
      ),
      word(
        'la fraise',
        'fraise',
        'Notre fraise est rouge à petits grains.',
        'Quel fruit rouge porte de tout petits grains ?',
      ),
      word(
        'le raisin',
        'raisin',
        'Les grains violets forment une grappe.',
        'Quel fruit violet forme une grappe ?',
      ),
      word(
        'la poire',
        'poire',
        'Notre poire est verte et arrondie en bas.',
        'Quel fruit vert est plus large en bas ?',
      ),
      word(
        'le citron',
        'citron',
        'Notre citron est jaune et acidulé.',
        'Quel fruit jaune a deux petits bouts pointus ?',
      ),
      word(
        'la pastèque',
        'pasteque',
        'Verte dehors, rouge dedans !',
        'Quel fruit a une peau verte et une chair rouge à pépins ?',
      ),
    ],
  },
  jours: {
    title: 'Les jours de la semaine',
    tint: '#c7e2e3',
    intro: 'Sept jours se suivent et la semaine recommence.',
    entries: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'].map((s, i) =>
      word(
        s,
        'calendrier',
        `${s[0].toUpperCase() + s.slice(1)} vient après ${['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][i]}.`,
      ),
    ),
  },
  saisons: {
    title: 'Les saisons',
    tint: '#e7dfb7',
    intro: 'Visitons quatre paysages. Les saisons ne se ressemblent pas partout dans le monde.',
    entries: [
      word(
        'le printemps',
        'printemps',
        'Ici, les fleurs s’ouvrent après une pluie douce.',
        'Dans notre imagier, quand le papillon visite-t-il les fleurs ?',
        'fleur',
      ),
      word(
        'l’été',
        'ete',
        'Dans ce paysage d’été, le soleil éclaire la plage.',
        'Dans notre imagier, en quelle saison emporte-t-on ce parasol ?',
        'parasol',
      ),
      word(
        'l’automne',
        'automne',
        'Ici, le vent emporte des feuilles rousses.',
        'Dans notre imagier, quand le vent emporte-t-il les feuilles rousses ?',
        'feuille',
      ),
      word(
        'l’hiver',
        'hiver',
        'Ici, on porte une écharpe. En hiver, il ne neige pas partout.',
        'Dans notre imagier, en quelle saison porte-t-on cette écharpe ?',
        'echarpe',
      ),
    ],
  },
  corps: {
    title: 'Le corps humain',
    tint: '#f0d2c8',
    intro: 'Fais connaissance avec Camille. Montre les parties de son corps.',
    entries: [
      ['la tête', 'tete', 'La tête repose sur le cou.'],
      ['les cheveux', 'cheveux', 'Les cheveux poussent sur la tête.'],
      ['les yeux', 'yeux', 'Les yeux permettent de voir.'],
      ['le nez', 'nez', 'Le nez permet de sentir.'],
      ['la bouche', 'bouche', 'On peut sourire avec la bouche.'],
      ['les oreilles', 'oreilles', 'Les oreilles permettent d’entendre.'],
      ['le cou', 'cou', 'Le cou relie la tête au buste.'],
      ['les épaules', 'epaules', 'On peut hausser les épaules.'],
      ['les bras', 'bras', 'On peut tendre les bras.'],
      ['les mains', 'mains', 'On peut applaudir avec les mains.'],
      ['les doigts', 'doigts', 'On peut compter sur ses doigts.'],
      ['le ventre', 'ventre', 'Le ventre se trouve devant.'],
      ['le dos', 'dos', 'Le dos se trouve derrière.'],
      ['les jambes', 'jambes', 'Les jambes nous soutiennent.'],
      ['les genoux', 'genoux', 'Les jambes se plient aux genoux.'],
      ['les pieds', 'pieds', 'Les pieds touchent le sol.'],
      ['les orteils', 'orteils', 'Les orteils sont les doigts des pieds.'],
    ].map(([w, a, d]) => word(w, a, d)),
  },
};
export const worlds = ['Mon premier apprentissage', 'Le monde autour de moi', 'Le temps et moi'];
// Diagram spreads: nearby facial details have a separate enlarged view.
export const bodyGroups = [
  [0, 1, 2, 3, 4, 5],
  [6, 7, 11, 12],
  [8, 9, 10],
  [13, 14, 15, 16],
];
export const bodyGroupNames = [
  'Le visage',
  'Le buste',
  'Les bras et les mains',
  'Les jambes et les pieds',
];
