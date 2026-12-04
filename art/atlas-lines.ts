import { subjects, subjectIds } from '../shared/subjects.ts';
import { availableDrills, bookLine, bookVoice, newBook } from '../shared/book.ts';
const lines: Record<string, string> = {
  'atlas/accueil':
    'Bienvenue dans le monde de Ludo ! Choisis ce que tu veux apprendre aujourd’hui !',
};
for (const id of subjectIds) {
  for (const phase of ['intro', 'discover', 'practice', 'finish'] as const) {
    for (const drill of availableDrills(id))
      for (let i = 0; i < subjects[id].entries.length; i++) {
        const b = { ...newBook(), phase, index: i, round: i, ordered: i, drill };
        lines[bookVoice(id, b)] = bookLine(id, b);
      }
  }
}
console.log(JSON.stringify(lines));
