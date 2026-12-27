// Every hybrid set must leave the cast room to act: no wall or furniture in
// front of the actors, and a floor that does not swallow their shoes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Textures paint on a canvas. Geometry does not need the pixels.
const nothing = () => new Proxy(function () {}, {
  get: (_, key) => key === Symbol.toPrimitive ? () => 0 : key === 'data' ? new Uint8ClampedArray(16384) : key === 'width' || key === 'height' ? 64 : nothing(),
  set: () => true,
  apply: () => nothing(),
});

export async function checkSets() {
  const {build} = createRequire(path.join(root, 'hybrid/package.json'))('esbuild');
  const {loadCatalog} = await import('./lib/bolum/compiler.mjs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sfs-sets-'));
  const had = globalThis.document;
  try {
    const outfile = path.join(dir, 'sets.mjs');
    await build({
      stdin: {contents: `export {buildLocation} from './src/hybrid/locations.ts';export * as THREE from 'three';`, resolveDir: path.join(root, 'hybrid'), loader: 'ts'},
      bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile, logLevel: 'error',
    });
    globalThis.document = {createElement: () => ({style: {}, getContext: nothing, addEventListener() {}}), createElementNS: () => ({style: {}, addEventListener() {}})};
    const {buildLocation, THREE} = await import(pathToFileURL(outfile));
    const ids = loadCatalog().locations;
    for (const id of ids) {
      const {group} = buildLocation(id, {});
      group.updateMatrixWorld(true);
      const solid = [];
      group.traverse(object => { if (object.isMesh) solid.push(object); });
      for (const mesh of solid) {
        const {min, max} = new THREE.Box3().setFromObject(mesh);
        if (max.z < .12 || min.z > 3) continue;
        const inside = (half, low, high) => max.x > -half && min.x < half && max.y > low && min.y < high;
        assert(!inside(1.5, .2, 1.5), `${id}: oyuncuların önünde nesne var, x ${min.x.toFixed(2)}..${max.x.toFixed(2)}, y ${min.y.toFixed(2)}..${max.y.toFixed(2)}`);
        assert(!(max.y - min.y > 2 && min.y < 1 && inside(2.5, 0, 3)), `${id}: duvar oyun alanını kesiyor, x ${min.x.toFixed(2)}..${max.x.toFixed(2)}`);
      }
      const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0));
      ray.layers.enableAll();
      const heights = [-1, -.5, 0, .5, 1].map(x => {
        ray.ray.origin.set(x, .3, .09);
        const hit = ray.intersectObjects(solid, false)[0];
        return hit ? hit.point.y : 0;
      }).sort((a, b) => a - b);
      assert(Math.abs(heights[2]) < .012, `${id}: zemin ayakları yutuyor (${heights[2].toFixed(3)})`);
    }
    return ids.length;
  } finally {
    if (had === undefined) delete globalThis.document; else globalThis.document = had;
    fs.rmSync(dir, {recursive: true, force: true});
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`${await checkSets()} mekân: oyun alanı açık, zemin düz.`);
