import * as T from 'three';
import { GLTFLoader } from '/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/three/examples/jsm/libs/meshopt_decoder.module.js';
export async function bake() {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setSize(540, 590);
  gl.setClearColor(0, 0);
  gl.toneMapping = T.NeutralToneMapping;
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/fox.glb');
  const scene = new T.Scene(),
    fox = model.scene.getObjectByName('Ludo');
  scene.attach(fox);
  const clay = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.61,
    side: T.DoubleSide,
  });
  fox.traverse((o) => {
    if (o.isMesh) o.material = clay;
  });
  for (const id of ['LidL', 'LidR']) fox.getObjectByName(id).visible = false;
  scene.add(new T.HemisphereLight(0xfff9e6, 0xb1beb5, 1.9));
  for (const [x, y, z, power, tint] of [
    [-4, 8, 6, 2.2, 0xffefce],
    [4, 5, -4, 2.4, 0xffdfae],
    [3, 3, 5, 0.55, 0xe8f5ff],
  ]) {
    const l = new T.DirectionalLight(tint, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const bounds = new T.Box3().setFromObject(fox),
    center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  const h = Math.max(size.y * 1.16, size.x * 1.23),
    w = (h * 540) / 590;
  const cam = new T.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 80);
  cam.position.copy(center).add(new T.Vector3(-0.25, 1.25, 16));
  cam.lookAt(center);
  const result = {},
    bones = ['Head', 'FreeArm', 'BrushArm', 'BrowL', 'BrowR', 'Jaw'];
  const base = bones.map((key) => fox.getObjectByName(key).rotation.clone());
  for (const [pose, head, turn, arm, brush, brow, jaw] of [
    ['welcome', 0.04, 0.1, 0.33, -0.23, 0.04, 0.09],
    ['point', -0.08, 0.29, 0.44, -0.34, -0.06, 0.03],
    ['think', 0.16, -0.18, 0.02, 0.08, 0.19, 0],
    ['cheer', 0, 0, 0.66, -0.45, 0.09, 0.18],
    ['kind', -0.14, 0.04, 0.07, 0.14, 0.08, 0.06],
    ['bow', -0.03, 0.02, 0.13, 0.16, 0, 0.05],
  ]) {
    bones.forEach((k, i) => fox.getObjectByName(k).rotation.copy(base[i]));
    const bone = (k) => fox.getObjectByName(k).rotation;
    bone('Head').z += head;
    bone('Head').y += turn;
    bone('Head').x += pose === 'bow' ? 0.21 : 0;
    bone('FreeArm').z += arm;
    bone('BrushArm').z += brush;
    bone('BrowL').z += brow;
    bone('Jaw').x += jaw;
    gl.render(scene, cam);
    result[pose] = gl.domElement.toDataURL('image/webp', 0.95);
  }
  gl.dispose();
  return result;
}
