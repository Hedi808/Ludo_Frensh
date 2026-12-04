import { bodyGroups, subjects, type Book } from './subjects.ts';
import type { Animal } from './animals.ts';
import type { Pigment } from './pigments.ts';
export const drills = ['find', 'match', 'order', 'identify'] as const;
export type Drill = (typeof drills)[number];
export const drillNames: Record<Drill, string> = {
  find: 'Trouver',
  match: 'Associer',
  order: 'Ordonner',
  identify: 'Nommer',
};
export type BookPhase = 'intro' | 'discover' | 'practice' | 'finish';
export interface BookState {
  phase: BookPhase;
  index: number;
  drill: Drill;
  round: number;
  ordered: number;
  choice: number | null;
  result: 'waiting' | 'retry' | 'correct';
  seed: number;
  turn: number;
}
export const newBook = (seed = 0, turn = 0): BookState => ({
  phase: 'intro',
  index: 0,
  drill: 'find',
  round: 0,
  ordered: 0,
  choice: null,
  result: 'waiting',
  seed: seed >>> 0,
  turn,
});
export const availableDrills = (id: Book): readonly Drill[] =>
  id === 'couleurs'
    ? ['find', 'identify', 'match']
    : id === 'jours' || id === 'nombres'
      ? ['find', 'match', 'order']
      : ['find', 'match'];
export const drillLabel = (id: Book, d: Drill) =>
  id === 'couleurs'
    ? {
        find: 'Trouver la couleur',
        identify: 'Quelle couleur ?',
        match: 'Associer les couleurs',
        order: 'Ordonner',
      }[d]
    : drillNames[d];
const mix = (n: number) => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (n ^ (n >>> 16)) >>> 0;
};
export const roundCount = (id: Book, d: Drill) => (d === 'order' ? 1 : subjects[id].entries.length);
// Each pass visits every entry. Choice positions are independently permuted.
export function targetOf(id: Book, b: BookState) {
  const n = subjects[id].entries.length;
  return b.drill === 'order' ? Math.min(n - 1, b.ordered) : (b.round + (b.seed % n)) % n;
}
export type QuestionSample =
  | { kind: 'picture'; art: string; label: string }
  | { kind: 'animal'; animal: Animal }
  | { kind: 'paintObject' | 'paintChip'; pigment: Pigment }
  | { kind: 'quantity'; count: number }
  | { kind: 'letter'; uppercase: string }
  | { kind: 'body'; index: number };
const picturedObjects: Record<string, string> = {
  horloge: 'Une horloge',
  carreau: 'Un carreau',
  fanion: 'Un fanion',
  porte: 'Une porte',
  baguette: 'Une baguette étoilée',
  medaillon: 'Un médaillon',
  fleur: 'Une fleur',
  parasol: 'Un parasol',
  feuille: 'Une feuille rousse',
  echarpe: 'Une écharpe',
};
const objectSample = (art: string): QuestionSample => ({
  kind: 'picture',
  art,
  label: picturedObjects[art] ?? art,
});
export function question(id: Book, b: BookState) {
  const items = subjects[id].entries,
    n = items.length,
    target = targetOf(id, b),
    e = items[target];
  const pool =
    id === 'corps' && b.drill === 'find'
      ? bodyGroups
          .find((g) => g.includes(target))!
          .filter((i) => (target === 12 ? i !== 11 : i !== 12))
      : Array.from({ length: n }, (_, i) => i);
  const salt = mix(b.seed + b.round * 79 + b.ordered * 11 + (b.drill === 'match' ? 19 : 7));
  const candidates = pool
    .filter((i) => i !== target && (b.drill !== 'order' || i >= b.ordered))
    .sort((a, c) => mix(a + salt) - mix(c + salt));
  const choices = [target, ...candidates.slice(0, 3)].sort(
    (a, c) => mix(a ^ salt ^ 919) - mix(c ^ salt ^ 919),
  );
  let prompt = '',
    visual:
      | 'letters'
      | 'lower'
      | 'numbers'
      | 'quantity'
      | 'pictures'
      | 'words'
      | 'body'
      | 'swatches'
      | 'paintObjects' = 'pictures',
    sample: QuestionSample | null = null;
  if (b.drill === 'order') {
    prompt =
      target === 0
        ? id === 'jours'
          ? 'Quel jour commence notre semaine ?'
          : 'Quel nombre vient en premier ?'
        : `Quel ${id === 'jours' ? 'jour' : 'nombre'} vient après ${items[target - 1].word} ?`;
    visual = id === 'jours' ? 'words' : 'numbers';
  } else if (id === 'couleurs') {
    const pigment = subjects.couleurs.entries[target];
    if (b.drill === 'find') {
      prompt = `Trouve la couleur : ${pigment.word}.`;
      visual = 'swatches';
    } else if (b.drill === 'identify') {
      prompt = `De quelle couleur est ${pigment.object} ?`;
      sample = { kind: 'paintObject', pigment };
      visual = 'words';
    } else {
      prompt = 'Quel objet a cette couleur ?';
      sample = { kind: 'paintChip', pigment };
      visual = 'paintObjects';
    }
  } else if (id === 'jours') {
    visual = 'words';
    prompt =
      b.drill === 'match'
        ? `Quel est le ${['premier', 'deuxième', 'troisième', 'quatrième', 'cinquième', 'sixième', 'septième'][target]} jour de notre semaine ?`
        : target % 2 === 0
          ? `Quel jour vient après ${items[(target + n - 1) % n].word} ?`
          : `Quel jour vient avant ${items[(target + 1) % n].word} ?`;
  } else if (id === 'alphabet') {
    prompt =
      b.drill === 'match'
        ? `Quelle minuscule correspond à ${e.word} ?`
        : `Montre la lettre ${e.word}.`;
    visual = b.drill === 'match' ? 'lower' : 'letters';
    sample =
      b.drill === 'match'
        ? { kind: 'letter', uppercase: subjects.alphabet.entries[target].uppercase }
        : null;
  } else if (id === 'nombres') {
    prompt =
      b.drill === 'match'
        ? `Où vois-tu ${target === 0 ? 'une pomme' : `${e.word} pommes`} ?`
        : 'Combien y a-t-il de pommes ?';
    visual = b.drill === 'match' ? 'quantity' : 'numbers';
    sample = b.drill === 'find' ? { kind: 'quantity', count: target + 1 } : null;
  } else if (id === 'corps') {
    prompt =
      b.drill === 'find' ? `Montre-moi ${e.word}.` : 'Quel mot correspond à la partie indiquée ?';
    visual = b.drill === 'find' ? 'body' : 'words';
    sample = b.drill === 'match' ? { kind: 'body', index: target } : null;
  } else if (id === 'saisons') {
    prompt = b.drill === 'find' ? 'Quelle est cette saison ?' : e.clue!;
    visual = 'words';
    sample =
      b.drill === 'find'
        ? { kind: 'picture', art: e.art, label: e.detail }
        : objectSample(e.object!);
  } else if (id === 'animaux') {
    const animal = subjects.animaux.entries[target];
    prompt = b.drill === 'match' ? `${animal.clue} Qui suis-je ?` : `Où est ${animal.word} ?`;
    visual = b.drill === 'match' ? 'words' : 'pictures';
    sample = { kind: 'animal', animal };
  } else if (b.drill === 'match') {
    prompt = e.clue!;
    visual = id === 'fruits' ? 'pictures' : 'words';
    sample = id === 'formes' ? objectSample(e.object!) : null;
  } else {
    prompt = `Où est ${e.word} ?`;
  }
  return { target, choices, prompt, visual, sample };
}
export type BookCommand =
  | { type: 'bookMode'; mode: 'discover' | Drill | 'finish' }
  | { type: 'bookPick'; subject: Book; turn: number; item: number }
  | { type: 'bookRandom' };
export function bookTransition(
  id: Book,
  b: BookState,
  c: BookCommand | { type: 'next' | 'previous' | 'restart' },
  now: number,
): BookState {
  const n = subjects[id].entries.length;
  const fresh = (patch: Partial<BookState>): BookState => ({
    ...b,
    choice: null,
    result: 'waiting',
    turn: b.turn + 1,
    ...patch,
  });
  const practice = (d: Drill) => fresh({ phase: 'practice', drill: d, round: 0, ordered: 0 });
  switch (c.type) {
    case 'restart':
      return newBook(now, b.turn + 1);
    case 'bookMode':
      return c.mode === 'discover' || c.mode === 'finish'
        ? fresh({ phase: c.mode })
        : availableDrills(id).includes(c.mode)
          ? practice(c.mode)
          : b;
    case 'bookRandom':
      return b.phase === 'discover' && id === 'alphabet'
        ? fresh({ index: (b.index + 1 + (mix(now + b.seed + b.turn) % (n - 1))) % n })
        : b;
    case 'next':
      if (b.phase === 'intro') return fresh({ phase: 'discover', index: 0 });
      if (b.phase === 'discover')
        return b.index + 1 < n ? fresh({ index: b.index + 1 }) : practice('find');
      if (b.phase === 'practice')
        return b.round + 1 < roundCount(id, b.drill)
          ? fresh({ round: b.round + 1 })
          : fresh({ phase: 'finish' });
      return b;
    case 'previous':
      if (b.phase === 'finish') return fresh({ phase: 'discover' });
      if (b.phase === 'practice')
        return b.round > 0
          ? fresh({ round: b.round - 1, ordered: 0 })
          : fresh({ phase: 'discover' });
      if (b.phase === 'discover')
        return b.index > 0 ? fresh({ index: b.index - 1 }) : fresh({ phase: 'intro' });
      return b;
    case 'bookPick': {
      if (
        c.subject !== id ||
        c.turn !== b.turn ||
        !Number.isInteger(c.item) ||
        c.item < 0 ||
        c.item >= n
      )
        return b;
      if (b.phase === 'discover' || (id === 'corps' && b.phase === 'intro'))
        return fresh({ phase: 'discover', index: c.item });
      if (b.phase !== 'practice' || b.result === 'correct') return b;
      const q = question(id, b);
      if (!q.choices.includes(c.item)) return b;
      if (c.item !== q.target) return fresh({ choice: c.item, result: 'retry' });
      if (b.drill === 'order')
        return fresh({
          choice: c.item,
          ordered: b.ordered + 1,
          result: b.ordered + 1 === n ? 'correct' : 'waiting',
        });
      return fresh({ choice: c.item, result: 'correct' });
    }
  }
}
export type AtlasVoice = `atlas/${string}`;
export function bookVoice(id: Book, b: BookState): AtlasVoice {
  const key =
    b.phase === 'intro'
      ? 'intro'
      : b.phase === 'finish'
        ? 'fin'
        : b.phase === 'discover'
          ? `mot-${b.index}`
          : `${b.drill}-${targetOf(id, b)}`;
  return `atlas/${id}-${key}`;
}
// Same script for voice authoring and on-screen fallback. Only finite registered clips are requested.
export function bookLine(id: Book, b: BookState) {
  const ch = subjects[id],
    e = ch.entries[b.index];
  return b.phase === 'intro'
    ? `${ch.title}. ${ch.intro}`
    : b.phase === 'finish'
      ? `Bravo à toute la classe ! À bientôt pour une nouvelle découverte !`
      : b.phase === 'practice'
        ? question(id, b).prompt
        : id === 'alphabet'
          ? subjects.alphabet.entries[b.index].spokenText
          : id === 'animaux'
            ? (subjects.animaux.entries[b.index].pronunciationText ?? e.word)
            : e.word;
}
