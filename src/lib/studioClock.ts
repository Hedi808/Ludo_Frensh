// Projector and phone wall clocks need not agree. Re-anchor on authoritative snapshots.
let server = Date.now(),
  anchor = performance.now();
export function anchorClock(now: number) {
  if (Number.isFinite(now)) {
    server = now;
    anchor = performance.now();
  }
}
export const studioTime = () => server + performance.now() - anchor;
