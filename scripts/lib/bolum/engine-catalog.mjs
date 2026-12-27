import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {LIGHTING_PRESETS} from '../../../hybrid/src/hybrid/scene-config.mjs';
import {CAMERA_MOVES, SHOT_TYPES, TRANSITIONS} from '../../../hybrid/src/hybrid/camera.mjs';
import {MUSIC_NAMES} from '../ses/music.mjs';
import {SFX_NAMES} from '../ses/sfx.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const web = path.join(root, 'skills/stick-figure/engine/template/web');

let cachedEngine = null;
let cachedCatalog = null;

function loadEngine() {
  if (cachedEngine) return cachedEngine;
  const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
  const ordered = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
  const excluded = new Set(['env.js', 'words.js', 'warp.js', 'shots.js', 'main.js']);
  const scripts = ordered.filter(file => !excluded.has(file) && fs.existsSync(path.join(web, file)));
  const parts = [];
  for (const file of scripts) {
    let source = fs.readFileSync(path.join(web, file), 'utf8');
    if (file === 'vendor/matter.min.js') {
      parts.push(`const Matter=(()=>{const module={exports:{}}; const exports=module.exports; const define=undefined;\n${source}\nreturn module.exports;})();`);
    } else {
      // Other agents are still wiring gag helpers into scene-plan. Fill only missing
      // methods in memory so beat-sheet compiles keep working against this copy.
      if (file === 'gag-motions.js' && !/\bmarkers\s*[:(]/.test(source)) {
        source = source.replace(
          'return Object.freeze({names,apply,pose,peak,duration,extent,travels:',
          'return Object.freeze({names,apply,pose,peak,duration,extent,markers:name=>({peak:peak(name)}),usesHands:()=>false,view:()=>"front",travels:',
        );
      }
      parts.push(source);
    }
  }
  parts.push(fs.readFileSync(path.join(root, 'Stick-Figure-Director-Rig/director-rig.js'), 'utf8'));
  parts.push(`return {
    StickScene, StickScenePlan, GagMotions, StickInteractions, StickWardrobe, StickFaces,
    StickExpressions, StickAct, StickViews, StickObjects, StickCreatures, StickComicProps, StickComicFx
  };`);
  cachedEngine = new Function(parts.join('\n'))();
  return cachedEngine;
}

function unique(values) {
  return [...new Set(values.filter(value => typeof value === 'string' && value))];
}

function aliasKeys(table) {
  return table && typeof table === 'object' ? Object.keys(table) : [];
}

function locationIds() {
  const ids = new Set([
    'location.hybrid-workroom',
    'location.hybrid-courtyard',
    'location.hanoi-street',
    'location.hanoi-sewer',
    'location.hanoi-office',
    'location.hanoi-farm',
  ]);
  const dir = path.join(root, 'hybrid/src/library/locations');
  const files = fs.readdirSync(dir).filter(file => file.endsWith('.mjs') && file !== 'kit.mjs' && file !== 'kit3.mjs');
  for (const file of files) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    if (!source.includes('export default')) continue;
    for (const match of source.matchAll(/(?:location|place)\(\s*'([^']+)'/g)) ids.add(`location.${match[1]}`);
    for (const match of source.matchAll(/id:\s*'((?:location\.)[^']+)'/g)) ids.add(match[1]);
  }
  return [...ids].sort();
}

function fxNames(fx) {
  return Object.keys(fx).filter(name => typeof fx[name] === 'function' && name !== 'applyShake');
}

export function loadEngineApis() {
  return loadEngine();
}

export function loadCatalog() {
  if (cachedCatalog) return cachedCatalog;
  const engine = loadEngine();
  const wardrobe = engine.StickWardrobe;
  const faces = engine.StickFaces;
  const expressions = engine.StickExpressions;
  const objects = engine.StickObjects;
  const creatures = engine.StickCreatures;
  const views = engine.StickViews;
  const comic = engine.StickComicProps;
  const humans = [...wardrobe.characters];
  const objectNames = [...objects.names];
  const creatureNames = [...creatures.names];
  const characterAliases = {
    ...objects.aliases,
    ...creatures.aliases,
  };
  const expressionNames = unique([
    ...engine.StickAct.expressions,
    ...expressions.names,
    ...aliasKeys(expressions.alias),
  ]);
  const gagMotions = [...engine.GagMotions.names];
  const interactions = [...engine.StickInteractions.names];
  const interactionAliases = aliasKeys(engine.StickInteractions.aliases);
  const comicItems = [...comic.ids];
  const heldItems = unique([...wardrobe.helds, ...aliasKeys(wardrobe.aliases.held), ...comicItems]);
  const viewNames = unique([...views.names, ...aliasKeys(views.alias)]);
  const faceParts = {
    eyes: unique([...faces.eyes, ...aliasKeys(faces.alias.eyes)]),
    brows: unique([...faces.brows, ...aliasKeys(faces.alias.brows)]),
    noses: unique([...faces.noses, ...aliasKeys(faces.alias.nose)]),
    mouths: unique([...faces.mouths, ...aliasKeys(faces.alias.mouth)]),
    heads: unique([...faces.heads, ...aliasKeys(faces.alias.head)]),
    ears: unique([...faces.ears, ...aliasKeys(faces.alias.ears)]),
    marks: unique([...faces.marks, ...aliasKeys(faces.alias.marks)]),
    irises: unique([...faces.irises, ...aliasKeys(faces.alias.iris)]),
    presets: [...faces.presets],
  };
  cachedCatalog = {
    actions: ['wait', 'wave', 'nod', 'shake', 'explain', 'shrug', 'gag', 'take', 'place', 'inspect', 'give', 'walk', 'interaction', 'interact', 'expression'],
    gagMotions,
    travellingGags: gagMotions.filter(name => engine.GagMotions.travels(name)),
    interactions,
    interactionAliases,
    soloInteractions: interactions.filter(name => engine.StickInteractions.solo(name)),
    pairInteractions: interactions.filter(name => !engine.StickInteractions.solo(name)),
    humans,
    objects: objectNames,
    creatures: creatureNames,
    characters: unique([...humans, ...objectNames, ...creatureNames, ...aliasKeys(characterAliases)]),
    characterAliases,
    expressions: expressionNames,
    moods: expressionNames,
    views: viewNames,
    hairs: unique([...wardrobe.hairs, ...aliasKeys(wardrobe.aliases.hair)]),
    beards: unique([...wardrobe.beards, ...aliasKeys(wardrobe.aliases.beard)]),
    glasses: unique([...wardrobe.glasses, ...aliasKeys(wardrobe.aliases.glasses)]),
    hats: unique([...wardrobe.hats, ...aliasKeys(wardrobe.aliases.hat)]),
    outfits: unique([...wardrobe.outfits, ...aliasKeys(wardrobe.aliases.outfit)]),
    builds: unique([...wardrobe.builds, ...aliasKeys(wardrobe.aliases.build)]),
    gears: unique([...wardrobe.gears, ...aliasKeys(wardrobe.aliases.gear)]),
    heldItems,
    comicItems,
    carryItems: unique(['bavul', ...heldItems]),
    faceParts,
    locations: locationIds(),
    lighting: Object.keys(LIGHTING_PRESETS),
    shots: [...SHOT_TYPES],
    transitions: [...TRANSITIONS],
    cameraMoves: [...CAMERA_MOVES],
    fx: unique([...fxNames(engine.StickComicFx), 'rain', 'water', ...gagMotions, 'give', 'take', 'place', 'walk']),
    sfx: [...SFX_NAMES],
    music: [...MUSIC_NAMES],
    legacyItems: ['letter', 'parcel', 'vial'],
    resolutions: ['720p', '1080p'],
  };
  return cachedCatalog;
}

export function resolveCharacter(name, catalog = loadCatalog()) {
  if (typeof name !== 'string' || !name) return null;
  if (catalog.humans.includes(name) || catalog.objects.includes(name) || catalog.creatures.includes(name)) return name;
  return catalog.characterAliases[name] ?? null;
}

export function isWideActor(character, catalog = loadCatalog()) {
  const resolved = resolveCharacter(character, catalog);
  return Boolean(resolved && (catalog.objects.includes(resolved) || catalog.creatures.includes(resolved)));
}

export function resolveComicItem(name, catalog = loadCatalog()) {
  if (typeof name !== 'string' || !name) return null;
  const key = name.toLocaleLowerCase('tr-TR');
  const aliases = {
    cable: 'charger', kablo: 'charger', charger: 'charger',
    phone: 'phone', telefon: 'phone',
    paper: 'paper', spacecraft: 'briefcase', rocket: 'briefcase',
    parcel: 'briefcase',
  };
  if (catalog.comicItems.includes(name)) return name;
  if (catalog.comicItems.includes(key)) return key;
  const mapped = aliases[key];
  return mapped && catalog.comicItems.includes(mapped) ? mapped : null;
}

export function resolveInteraction(name, catalog = loadCatalog()) {
  if (typeof name !== 'string' || !name) return null;
  if (catalog.interactions.includes(name)) return name;
  const engine = loadEngine();
  return engine.StickInteractions.resolve(name) ?? engine.StickInteractions.aliases[name] ?? null;
}

export function listNames(names) {
  return [...names].join(', ');
}

export {root as repoRoot};
