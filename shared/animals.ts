import type { Entry } from './subjects.ts';

type Article = 'le' | 'la' | 'l’';
function animal<const Id extends string>(
  id: Id,
  article: Article,
  frenchName: string,
  detail: string,
  clue: string,
  alt: string,
) {
  return {
    id,
    article,
    frenchName,
    word: article + (article === 'l’' ? '' : ' ') + frenchName,
    detail,
    clue,
    alt,
    art: id,
    image: `/atlas/animals/${id}.svg` as const,
  };
}

// One entry supplies the clue, answer and portrait in discovery and both games.
// Array order is the teaching order, not a separate index into a list of images.
export const animals = [
  animal(
    'chat',
    'le',
    'chat',
    'Le chat a des moustaches.',
    'Je miaule et je ronronne.',
    'Un chat roux aux oreilles pointues et aux longues moustaches.',
  ),
  animal(
    'chien',
    'le',
    'chien',
    'Le chien a du flair.',
    'J’aboie pour me faire entendre.',
    'Un chien aux oreilles tombantes, avec une tache autour de l’œil.',
  ),
  animal(
    'vache',
    'la',
    'vache',
    'La vache broute dans le pré.',
    'Je meugle dans le pré.',
    'Une vache tachetée au large museau rose.',
  ),
  animal(
    'cheval',
    'le',
    'cheval',
    'Le cheval galope.',
    'J’ai une crinière et des sabots.',
    'Un cheval brun à la crinière sombre et au long museau.',
  ),
  animal(
    'mouton',
    'le',
    'mouton',
    'Le mouton a une toison de laine.',
    'Ma toison est faite de laine.',
    'Un mouton à la toison bouclée et au museau brun.',
  ),
  animal(
    'lion',
    'le',
    'lion',
    'Ce lion porte une grande crinière.',
    'Je rugis et je porte une crinière.',
    'Un lion doré entouré de sa crinière rousse.',
  ),
  animal(
    'elephant',
    'l’',
    'éléphant',
    'L’éléphant a une longue trompe.',
    'Je bois avec ma longue trompe.',
    'Un éléphant gris aux grandes oreilles et à la trompe recourbée.',
  ),
  animal(
    'lapin',
    'le',
    'lapin',
    'Le lapin bondit sur ses pattes.',
    'J’ai de longues oreilles et je bondis.',
    'Un lapin clair aux longues oreilles roses.',
  ),
  animal(
    'oiseau',
    'l’',
    'oiseau',
    'Cet oiseau déploie ses ailes.',
    'J’ai des plumes et un bec.',
    'Un oiseau bleu avec un bec jaune et deux petites pattes.',
  ),
  animal(
    'poisson',
    'le',
    'poisson',
    'Le poisson nage avec ses nageoires.',
    'Je vis dans l’eau et j’ai des nageoires.',
    'Un poisson doré avec une queue en éventail et des nageoires.',
  ),
] as const;
export type Animal = (typeof animals)[number] &
  Entry & {
    sound?: `/audio/${string}`;
    pronunciationText?: string;
  };
