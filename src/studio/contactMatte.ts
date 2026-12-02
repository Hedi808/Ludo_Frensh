import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three';
/** Three soft lobes on one small ground quad. Moves with the miniature. */
export function contactMatte() {
  const image = document.createElement('canvas');
  image.width = 128;
  image.height = 96;
  const ctx = image.getContext('2d')!;
  for (const [x, y, rx, ry, a] of [
    [62, 43, 62, 44, 0.30],
    [43, 63, 32, 25, 0.57],
    [81, 61, 31, 25, 0.54],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0.07, 0, 0, 1);
    gradient.addColorStop(0, `rgba(73,42,27,${a})`);
    gradient.addColorStop(1, 'rgba(73,42,27,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const map = new CanvasTexture(image),
    geo = new PlaneGeometry(3.1, 2.24),
    material = new MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  const mesh = new Mesh(geo, material);
  mesh.rotation.x = -Math.PI / 2;
  return {
    mesh,
    dispose() {
      geo.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
