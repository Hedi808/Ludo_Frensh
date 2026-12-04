import type { Entry } from './subjects.ts';
export interface LetterEntry extends Entry {
  uppercase: string;
  lowercase: string;
  spokenText: string;
  exampleWord: string;
  exampleImage: string;
}

// The forms belong on the page. Only the French name goes to the voice authoring
// pipeline (and to the local speech-synthesis fallback), never the example line.
// Some names are safest as a single character in fr-FR: for instance Hortense
// spells out « cu » and « enne ». Conversely « ix » is read as a Roman numeral.
function letter(
  uppercase: string,
  spokenText: string,
  exampleWord: string,
  exampleImage: string,
): LetterEntry {
  return {
    uppercase,
    lowercase: uppercase.toLowerCase(),
    spokenText,
    exampleWord,
    exampleImage,
    word: uppercase,
    art: exampleImage,
    detail: `${uppercase} comme ${exampleWord}.`,
  };
}
export const alphabet: readonly LetterEntry[] = [
  letter('A', 'a', 'un avion', 'avion'),
  letter('B', 'bé', 'un ballon', 'ballon'),
  letter('C', 'C', 'un chat', 'chat'),
  letter('D', 'dé', 'un dinosaure', 'dinosaure'),
  letter('E', 'e', 'un éléphant', 'elephant'),
  letter('F', 'F', 'une fleur', 'fleur'),
  letter('G', 'gé', 'une girafe', 'girafe'),
  letter('H', 'hache', 'un hérisson', 'herisson'),
  letter('I', 'i', 'un igloo', 'igloo'),
  letter('J', 'ji', 'un jus', 'jus'),
  letter('K', 'K', 'un koala', 'koala'),
  letter('L', 'elle', 'un lapin', 'lapin'),
  letter('M', 'emme', 'un mouton', 'mouton'),
  letter('N', 'N', 'un nuage', 'nuage'),
  letter('O', 'o', 'une orange', 'orange'),
  letter('P', 'pé', 'une pomme', 'pomme'),
  letter('Q', 'Q', 'une quille', 'quille'),
  letter('R', 'erre', 'un renard', 'renard'),
  letter('S', 'esse', 'un soleil', 'soleil'),
  letter('T', 'té', 'une tortue', 'tortue'),
  letter('U', 'u', 'une usine', 'usine'),
  letter('V', 'vé', 'un vélo', 'velo'),
  letter('W', 'double vé', 'un wagon', 'wagon'),
  letter('X', 'ixe', 'un xylophone', 'xylophone'),
  letter('Y', 'i grec', 'un yo-yo', 'yoyo'),
  letter('Z', 'zède', 'un zèbre', 'zebre'),
];
