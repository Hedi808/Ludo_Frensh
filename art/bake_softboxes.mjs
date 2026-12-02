// Bake Three's synthetic studio softboxes once, instead of compiling its GGX
// convolution on every classroom GPU. No external light maps or services.
import { build } from 'vite';
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const id = 'virtual:lf-softboxes';
const source = `import {WebGLRenderer,PMREMGenerator} from 'three';import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';globalThis.bake=()=>{const gl=new WebGLRenderer(),gen=new PMREMGenerator(gl),room=new RoomEnvironment(),rt=gen.fromScene(room,.024,.1,100,{size:64});const raw=new Uint16Array(rt.width*rt.height*4);gl.readRenderTargetPixels(rt,0,0,rt.width,rt.height,raw);const u=new Uint8Array(raw.buffer);let text='';for(let i=0;i<u.length;i+=4096)text+=String.fromCharCode(...u.subarray(i,i+4096));const data={width:rt.width,height:rt.height,rgba:btoa(text)};room.dispose();gen.dispose();rt.dispose();gl.dispose();return data;};`;
const bundle = await build({
  configFile: false,
  logLevel: 'silent',
  plugins: [
    {
      name: 'studio-probe',
      resolveId: (v) => (v === id ? '\0' + id : null),
      load: (v) => (v === '\0' + id ? source : null),
    },
  ],
  build: { write: false, minify: true, rollupOptions: { input: id, output: { format: 'iife' } } },
});
const b = await chromium.launch({ channel: 'chromium' });
try {
  const p = await b.newPage();
  await p.setContent('<canvas></canvas>');
  await p.addScriptTag({ content: bundle.output[0].code });
  const { width: w, height: h, rgba } = await p.evaluate(() => globalThis.bake());
  const raw = Buffer.from(rgba, 'base64'),
    data = new Uint8Array(raw.length / 2);
  const half = (h) => ((h & 1023) / 1024 + (h >> 10 ? 1 : 0)) * 2 ** ((h >> 10 || 1) - 15);
  for (let i = 0; i < w * h; i++) {
    const v = [0, 1, 2].map((c) => half(raw.readUInt16LE((4 * i + c) * 2))),
      max = Math.max(...v);
    if (max < 1e-12) continue;
    const exp = Math.floor(Math.log2(max)) + 1;
    v.forEach((n, c) => (data[4 * i + c] = Math.floor((256 * n) / 2 ** exp)));
    data[i * 4 + 3] = exp + 128;
  }
  const bytes = [];
  for (let y = h - 1; y >= 0; y--) {
    bytes.push(2, 2, w >> 8, w & 255);
    for (let c = 0; c < 4; c++) {
      const row = Array.from({ length: w }, (_, x) => data[(w * y + x) * 4 + c]);
      let x = 0;
      while (x < w) {
        let run = 1;
        while (run < 127 && x + run < w && row[x + run] === row[x]) run++;
        if (run >= 3) {
          bytes.push(128 + run, row[x]);
          x += run;
        } else {
          const start = x++;
          while (x < w && x - start < 128 && !(row[x] === row[x + 1] && row[x] === row[x + 2])) x++;
          bytes.push(x - start, ...row.slice(start, x));
        }
      }
    }
  }
  const hdr = Buffer.concat([
    Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`),
    Buffer.from(bytes),
  ]);
  await writeFile('public/studio/softboxes.hdr', hdr);
  console.log(`Baked CubeUV ${w} x ${h}, ${hdr.length} bytes.`);
} finally {
  await b.close();
}
