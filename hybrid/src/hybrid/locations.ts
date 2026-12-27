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
    } else {
      throw new Error(`Hibrit mekân bulunamadı: ${id}`);
    }
  }
  if (!location?.group?.isGroup || !Number.isFinite(location.floorY)
    || ![location.stage?.width, location.stage?.depth].every(n => Number.isFinite(n) && n > 0)) {
    throw new Error(`Mekân group, floorY ve pozitif stage ölçülerini vermeli: ${id}`);
  }
  for (const x of Object.values(id === 'location.hybrid-workroom' ? {} : tables ?? {})) {
    const table = createContactTable(x);
    table.position.y = location.floorY;
    location.group.add(table);
  }
  return location;
}
