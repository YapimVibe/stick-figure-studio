import * as THREE from 'three';
import {createHanoiLocation, type HanoiLocation} from '../library';
import {createContactTable, createCourierWorkroom} from './room';
import modules from '../generated/locations.mjs';

export type Location = {
  group: THREE.Group;
  lights?: THREE.Light[];
  floorY: number;
  stage: {width: number; depth: number};
  update?: (t: number) => void;
};
type LocationModule = {id: string; build: (engine: typeof THREE) => Location};
const registry = new Map<string, LocationModule>();

for (const location of modules as LocationModule[]) {
  if (!/^location\.[a-z0-9-]+$/.test(location?.id) || typeof location.build !== 'function') {
    throw new Error('Mekân modülü location.* kimliği ve build(THREE) vermeli.');
  }
  if (registry.has(location.id)) throw new Error(`Yinelenen mekân: ${location.id}`);
  registry.set(location.id, location);
}

/** Height of the surface under the cast: rugs, stage mats and raised floors. */
function groundLevel(group: THREE.Group, floorY: number) {
  group.updateMatrixWorld(true);
  const solid: THREE.Object3D[] = [];
  group.traverse(object => { if ((object as THREE.Mesh).isMesh) solid.push(object); });
  const ray = new THREE.Raycaster();
  ray.layers.enableAll();
  const heights = [-1, -.5, 0, .5, 1].map(x => {
    ray.set(new THREE.Vector3(x, floorY + .13, .09), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObjects(solid, false)[0];
    return hit ? hit.point.y - floorY : 0;
  }).sort((a, b) => a - b);
  return Math.max(0, heights[2]);
}

export function buildLocation(id: string, tables: Record<string, number>): Location {
  let location: Location;
  if (id === 'location.hybrid-workroom') {
    location = {group: createCourierWorkroom(tables), floorY: 0, stage: {width: 12, depth: 15}};
  } else {
    const module = registry.get(id);
    if (module) {
      location = module.build(THREE);
    } else if (['location.hanoi-street', 'location.hanoi-sewer', 'location.hanoi-office', 'location.hanoi-farm'].includes(id)) {
      const pack = createHanoiLocation(id.slice('location.hanoi-'.length) as HanoiLocation);
      location = {group: pack.group, floorY: 0, stage: {width: 9, depth: 12}};
      pack.group.removeFromParent();
      // The original lights are siblings of the set, so detaching it leaves lit materials black.
      const {sun, ambient} = pack.world;
      pack.group.add(sun, sun.target, ambient);
      // The office desk stands at the front of its own set and would cover the
      // cast from the chest down. Slide that set behind the stage line.
      if (id === 'location.hanoi-office') {
        const behind = new THREE.Group();
        behind.add(pack.group);
        pack.group.position.z = -2.1;
        location.group = behind;
      }
    } else {
      throw new Error(`Hibrit mekân bulunamadı: ${id}`);
    }
  }
  // These sets use ordinary lit materials instead of the library's two-tone shader.
  if (/^location\.(hanoi-|hybrid-courtyard$)/.test(id)) location.group.userData.plainLit = true;
  if (!location?.group?.isGroup || !Number.isFinite(location.floorY)
    || ![location.stage?.width, location.stage?.depth].every(n => Number.isFinite(n) && n > 0)) {
    throw new Error(`Mekân group, floorY ve pozitif stage ölçülerini vermeli: ${id}`);
  }
  // The cast stands on y = 0. A mat under it would swallow the shoes and their
  // shadows, so the whole set is lowered by the thickness of that surface.
  const ground = groundLevel(location.group, location.floorY);
  location.group.position.y -= ground;
  for (const x of Object.values(id === 'location.hybrid-workroom' ? {} : tables ?? {})) {
    const table = createContactTable(x);
    table.position.y = location.floorY + ground;
    location.group.add(table);
  }
  return location;
}
