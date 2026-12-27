const OBJECT_CHARACTERS = new Set([
  'sarjAleti', 'yeniKablo', 'telefon', 'buzdolabi', 'calarSaat', 'corap',
  'tostMakinesi', 'kumanda', 'televizyon', 'bavul', 'terlik', 'supurge',
  'lamba', 'caydanlik', 'charger', 'phone', 'fridge', 'alarm-clock',
]);

export const STAGING_LIMITS = Object.freeze({
  readableSpan: 1200,
  humanGap: 520,
  objectGap: 850,
});

const finite = value => Number.isFinite(value);
const characterName = actor => actor?.style?.character ?? actor?.character ?? '';
export const isObjectActor = actor => Boolean(actor?.objectActor || actor?.style?.objectActor || OBJECT_CHARACTERS.has(characterName(actor)));

function warning(message, warnings) {
  warnings.push(message);
}

export function stageCast(cast, {maxSpan = STAGING_LIMITS.readableSpan, warn = true} = {}) {
  const actors = (cast ?? []).map(actor => ({...actor}));
  const warnings = [];
  if (!actors.length) return {actors, warnings};
  const original = actors.map(actor => finite(actor.x) ? actor.x : 0);
  const center = original.reduce((sum, x) => sum + x, 0) / original.length;
  const span = Math.max(...original) - Math.min(...original);
  const scale = span > maxSpan && span > 0 ? maxSpan / span : 1;
  actors.forEach((actor, index) => { actor.x = center + (original[index] - center) * scale; });

  for (let i = 1; i < actors.length; i++) {
    const gap = Math.abs(actors[i].x - actors[i - 1].x);
    const required = isObjectActor(actors[i]) || isObjectActor(actors[i - 1])
      ? STAGING_LIMITS.objectGap : STAGING_LIMITS.humanGap;
    if (gap >= required) continue;
    const direction = actors[i].x >= actors[i - 1].x ? 1 : -1;
    const delta = (required - gap) / 2;
    actors[i - 1].x -= direction * delta;
    actors[i].x += direction * delta;
  }

  const finalSpan = Math.max(...actors.map(actor => actor.x)) - Math.min(...actors.map(actor => actor.x));
  if (finalSpan > maxSpan * 1.35) warning(`Kadraj için kadro hâlâ geniş (${Math.round(finalSpan)} birim).`, warnings);
  for (let i = 1; i < actors.length; i++) {
    const gap = Math.abs(actors[i].x - actors[i - 1].x);
    const required = isObjectActor(actors[i]) || isObjectActor(actors[i - 1])
      ? STAGING_LIMITS.objectGap : STAGING_LIMITS.humanGap;
    if (gap < required) warning(`Oyuncu ${i - 1} ile ${i} çakışıyor (${Math.round(gap)} < ${required}).`, warnings);
  }
  if (warn) for (const message of warnings) console.warn(`[staging] ${message}`);
  return {actors, warnings, changed: actors.some((actor, index) => actor.x !== original[index])};
}

export function stagePlan(plan, options = {}) {
  const result = stageCast(plan?.actors, options);
  return {...plan, actors: result.actors, stagingWarnings: result.warnings};
}

export function diagnoseCast(cast) {
  return stageCast(cast, {warn: false}).warnings;
}
