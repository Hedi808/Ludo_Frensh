import { isHue, type Hue } from './pigments.ts';
import { isTemplate, templates, PAPER_W, PAPER_H, type TemplateId } from './templates.ts';
export const tools = ['fill', 'brush', 'eraser'] as const,
  widths = [5, 14, 30] as const;
export type Tool = (typeof tools)[number];
export type Width = (typeof widths)[number];
export interface Desk {
  tool: Tool;
  color: Hue;
  size: Width;
  template: TemplateId;
}
export const newDesk = (): Desk => ({ tool: 'fill', color: 'rouge', size: 14, template: 'maison' });
export type DeskCommand =
  | { type: 'inkColor'; color: Hue }
  | { type: 'inkTool'; tool: Tool }
  | { type: 'inkSize'; size: Width }
  | { type: 'inkTemplate'; template: TemplateId };
export function isDeskCommand(v: Record<string, unknown>): boolean {
  switch (v.type) {
    case 'inkColor':
      return isHue(v.color);
    case 'inkTool':
      return tools.includes(v.tool as Tool);
    case 'inkSize':
      return widths.includes(v.size as Width);
    case 'inkTemplate':
      return isTemplate(v.template);
    default:
      return false;
  }
}
export type Mark =
  | { kind: 'stroke'; tool: 'brush' | 'eraser'; size: Width; color: Hue; xy: number[] }
  | { kind: 'fill'; region: number; color: Hue }
  | { kind: 'clear' };
export type Edit = Mark | { kind: 'undo' | 'redo' };
export interface Paper {
  rev: number;
  cursor: number;
  marks: Mark[];
}
export const blankPaper = (): Paper => ({ rev: 0, cursor: 0, marks: [] });
export const MAX_POINTS = 512,
  MAX_MARKS = 192;
export function validEdit(v: unknown, id: TemplateId): v is Edit {
  if (!v || typeof v !== 'object' || !('kind' in v)) return false;
  switch (v.kind) {
    case 'clear':
    case 'undo':
    case 'redo':
      return true;
    case 'fill':
      return (
        'region' in v &&
        Number.isInteger(v.region) &&
        Number(v.region) >= 0 &&
        Number(v.region) < templates[id].regions.length &&
        'color' in v &&
        isHue(v.color)
      );
    case 'stroke':
      return (
        'tool' in v &&
        (v.tool === 'brush' || v.tool === 'eraser') &&
        'size' in v &&
        widths.includes(v.size as Width) &&
        'color' in v &&
        isHue(v.color) &&
        'xy' in v &&
        Array.isArray(v.xy) &&
        v.xy.length >= 2 &&
        v.xy.length <= MAX_POINTS * 2 &&
        v.xy.length % 2 === 0 &&
        v.xy.every((n, i) => Number.isInteger(n) && n >= 0 && n <= (i % 2 ? PAPER_H : PAPER_W))
      );
    default:
      return false;
  }
}
export function visibleMarks(p: Paper) {
  const a = p.marks.slice(0, p.cursor);
  return a.slice(a.map((m) => m.kind).lastIndexOf('clear') + 1);
}
export function fillsOf(p: Paper) {
  const fills: Record<number, Hue> = {};
  for (const m of visibleMarks(p)) if (m.kind === 'fill') fills[m.region] = m.color;
  return fills;
}
/** Vector actions only. Redo is invalidated by a new edit. Clearing a full page
 * remains undoable; the next action on that fresh page starts a new journal. */
export function editPaper(p: Paper, id: TemplateId, edit: Edit): Paper {
  if (!validEdit(edit, id)) return p;
  const rev = p.rev + 1;
  if (edit.kind === 'undo') return p.cursor ? { ...p, rev, cursor: p.cursor - 1 } : p;
  if (edit.kind === 'redo')
    return p.cursor < p.marks.length ? { ...p, rev, cursor: p.cursor + 1 } : p;
  if (edit.kind === 'fill' && fillsOf(p)[edit.region] === edit.color) return p;
  if (edit.kind === 'clear' && !visibleMarks(p).length) return p;
  let marks = p.marks.slice(0, p.cursor);
  if (marks.length >= MAX_MARKS) {
    const last = marks.map((m) => m.kind).lastIndexOf('clear');
    if (last >= 0) marks = marks.slice(last + 1);
    else if (edit.kind !== 'clear') return p;
  }
  if (edit.kind === 'stroke' || edit.kind === 'fill' || edit.kind === 'clear') marks.push(edit);
  return { rev, cursor: marks.length, marks };
}
