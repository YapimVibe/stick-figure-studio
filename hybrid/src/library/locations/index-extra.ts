import swimmingPool from './swimming-pool.mjs';
import marsSurface from './mars-surface.mjs';
import courtroom from './courtroom.mjs';
import elevator from './elevator.mjs';
import submarine from './submarine.mjs';
import bank from './bank.mjs';
import hospital from './hospital.mjs';
import market from './market.mjs';

export const extraLocations = [
  swimmingPool,
  marsSurface,
  courtroom,
  elevator,
  submarine,
  bank,
  hospital,
  market,
];
export const extraLocationById = new Map(extraLocations.map((x) => [x.id, x]));
export function buildExtraLocation(id: string, THREE: unknown) {
  const x = extraLocationById.get(id);
  if (!x) throw new Error('Unknown extra location: ' + id);
  return x.build(THREE);
}
export default extraLocations;
