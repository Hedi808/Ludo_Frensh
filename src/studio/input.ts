import type { Color } from '../../shared/lesson';
// Both input devices speak CSS pixels. Only the renderer turns them into NDC.
export type Target = Color | 'canvas' | null;
export type StudioInput = {
  hit: (x: number, y: number, select: boolean) => Target;
  focus: (value: Target) => void;
};
let active: StudioInput | null = null;
export function bindStudio(port: StudioInput) {
  active = port;
  return () => {
    if (active === port) active = null;
  };
}
export function hitStudio(x: number, y: number, select = false) {
  return active?.hit(x, y, select) ?? null;
}
export function focusStudio(target: Target) {
  active?.focus(target);
}
