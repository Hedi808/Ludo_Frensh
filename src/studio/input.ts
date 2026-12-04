import type { Color } from '../../shared/lesson';
// Bench centres from the fixed studio camera, in percent of the lens width.
export const POT_X: Record<Color, number> = {
  rouge: 18.938,
  bleu: 39.646,
  jaune: 60.354,
  vert: 81.062,
};
export type Target = Color | 'canvas' | null;
export const controlId = (target: NonNullable<Target>) => `studio-control-${target}`;

// A raycast and a plate label activate the same semantic button. Disabled state,
// keyboard activation and the lesson command itself belong to that control.
export function activateTarget(target: NonNullable<Target>) {
  const control = document.getElementById(controlId(target));
  if (
    control instanceof HTMLButtonElement &&
    !control.disabled &&
    !document.querySelector('dialog[open]')
  )
    control.click();
}

export function remoteControlAt(element: Element | null): HTMLButtonElement | null {
  const button =
    element?.closest('button') ??
    element?.closest<HTMLLabelElement>('label[data-studio-label]')?.control;
  return button instanceof HTMLButtonElement && button.hasAttribute('data-remote') ? button : null;
}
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
