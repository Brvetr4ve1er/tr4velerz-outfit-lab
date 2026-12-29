// Local only. No dependencies, writes, network access or execution of recovered JS.
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(readFileSync(resolve(here, 'inventory.json'), 'utf8'));
const root = process.argv[2] ? resolve(process.argv[2]) : resolve(here, manifest.runtimeRoot);
const errors = [];
function scan(label, fn) {
  try { fn(); } catch (err) { errors.push(label + ' — ' + err.message); }
}
function check(ok, message) { if (!ok) throw Error(message); }
function verifyGLB(b) {
  check(b.toString('ascii',0,4) === 'glTF' && b.readUInt32LE(4) === 2, 'expected GLB v2');
  check(b.readUInt32LE(8) === b.length, 'invalid GLB length');
  let doc, bin;
  for (let p = 12; p < b.length;) {
    const len = b.readUInt32LE(p);
    const kind = b.readUInt32LE(p + 4);
    check(len % 4 === 0 && p + 8 + len <= b.length, 'invalid GLB chunk');
    if (p === 12) {
      check(kind === 0x4e4f534a, 'missing JSON chunk');
      doc = JSON.parse(b.toString('utf8', p + 8, p + 8 + len));
    }
    if (kind === 0x004e4942) bin = len;
    p += 8 + len;
  }
  check(doc?.asset?.version === '2.0' && doc.meshes?.length, 'mesh missing');
  check(bin > 0 && doc.buffers?.[0]?.byteLength <= bin, 'geometry data missing');
}
function verifyRuntime(file, b) {
  check(b.length > 0, 'empty');
  if (file.endsWith('.glb')) {
    verifyGLB(b);
    check(!manifest.sourceModels.some(m => m.bytes === b.length), 'looks like a raw source mesh');
  } else if (file.endsWith('.webp')) {
    check(b.toString('ascii',0,4) === 'RIFF' && b.toString('ascii',8,12) === 'WEBP'
      && b.readUInt32LE(4) + 8 === b.length, 'invalid WebP container');
  } else {
    const text = b.toString('utf8');
    check(!text.startsWith('version https://git-lfs.'), 'LFS pointer');
    if (file === 'index.html') check(/app\.js/.test(text) && /style\.css/.test(text), 'check runtime paths');
    if (file === 'app.js') check(['three/webgpu','three/tsl','GLTFLoader','WebGPURenderer','GEAR'].every(s => text.includes(s)), 'check source version');
  }
}
for (const ref of manifest.referenceCopies) scan(ref.path, () => {
  const b = readFileSync(resolve(here,ref.path));
  check(b.length === ref.bytes && b.readUInt16BE(0) === 0xffd8 && b.readUInt16BE(b.length-2) === 0xffd9, 'reference truncated or replaced');
});
for (const file of manifest.runtimeFilesExpected) scan(file, () => verifyRuntime(file,readFileSync(resolve(root,file))));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('File checks passed. Test the stage, controls and rendering separately.');
}
