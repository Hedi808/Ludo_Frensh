// Teaching colours are independent of the four physical pots in atelier.glb.
function ink<const K extends string>(
  id: K,
  word: string,
  hex: string,
  object: string,
  detail: string,
) {
  return { id, word, hex, object, detail, art: `pigment-${id}` };
}
export const pigments = [
  ink('rouge', 'rouge', '#dc4842', 'la pomme', 'La pomme est rouge.'),
  ink('bleu', 'bleu', '#387dce', 'le bateau', 'La coque du bateau est bleue.'),
  ink('jaune', 'jaune', '#ffd046', 'le soleil', 'Le soleil est jaune.'),
  ink('vert', 'vert', '#489956', 'la feuille', 'La feuille est verte.'),
  ink('orange', 'orange', '#f39027', 'l’orange', 'La peau de cette orange est orange.'),
  ink('violet', 'violet', '#8351ac', 'le raisin', 'Le raisin est violet.'),
  ink('rose', 'rose', '#ee8cb5', 'la tulipe', 'La tulipe est rose.'),
  ink('marron', 'marron', '#865536', 'l’ours', 'Cet ours est marron.'),
  ink('noir', 'noir', '#272831', 'le chapeau', 'Le chapeau est noir.'),
  ink('blanc', 'blanc', '#ffffff', 'le nuage', 'Le nuage est blanc.'),
  ink('gris', 'gris', '#92999e', 'le galet', 'Le galet est gris.'),
  ink('turquoise', 'turquoise', '#32bdba', 'le poisson', 'Le poisson est turquoise.'),
  ink('beige', 'beige', '#dec7a3', 'le coquillage', 'Le coquillage est beige.'),
  ink('bleu-clair', 'bleu clair', '#a3d7f3', 'la plume', 'La plume est bleu clair.'),
  ink('bleu-fonce', 'bleu foncé', '#254477', 'le cartable', 'Le cartable est bleu foncé.'),
  ink('vert-clair', 'vert clair', '#a4d779', 'le petit pois', 'Le petit pois est vert clair.'),
  ink('vert-fonce', 'vert foncé', '#25583d', 'le sapin', 'Le sapin est vert foncé.'),
] as const;
export type Pigment = (typeof pigments)[number] & { clue?: string };
export type Hue = Pigment['id'];
export const paintBox = Object.fromEntries(pigments.map((p) => [p.id, p])) as Record<Hue, Pigment>;
export const isHue = (x: unknown): x is Hue => typeof x === 'string' && Object.hasOwn(paintBox, x);
