import fs from 'node:fs';
import {stageCast} from '../../../hybrid/src/hybrid/staging.mjs';
import {
  isWideActor, loadCatalog, loadEngineApis, resolveCharacter, resolveComicItem, resolveInteraction,
} from './engine-catalog.mjs';
import {actorStyle, assertValidEpisode, normalizeCastList} from './validate.mjs';

const ITEM_ALIASES = new Map([
  ['cable', 'letter'], ['charger', 'letter'], ['kablo', 'letter'], ['phone', 'vial'],
  ['telefon', 'vial'], ['paper', 'letter'], ['paper-plane', 'letter'], ['spacecraft', 'parcel'],
  ['roket', 'parcel'], ['mars', 'vial'], ['cup', 'vial'], ['calculator', 'parcel'],
]);
const PUNCH_ACTIONS = new Set(['gag', 'give', 'place', 'take', 'inspect', 'interaction']);
const SHOT_TYPES = new Set(['wide', 'medium', 'close', 'two-shot', 'insert', 'reaction']);

const WORLD_FX = new Set(['rain', 'water', 'vignette', 'fire']);
const HARD_GAGS = new Set(['slipFall', 'laughFall', 'faint', 'stompAngry', 'sneezeLaunch', 'pushUpFail', 'carryOverhead', 'liftFail', 'knockDoor', 'kickHurt', 'duckExplosion', 'hammerThumb']);
const HARD_INTERACTIONS = {slipperThrow: 'impact', slapBonk: 'impact', pushFall: 'impact', highFiveMiss: 'reaction', tugOfWar: 'reaction', sleepJolt: 'impact', packSuitcase: 'reaction', plugSocket: 'impact'};

const asFinite = (value, fallback) => Number.isFinite(value) ? value : fallback;
const words = text => String(text ?? '').trim().split(/\s+/u).filter(Boolean);

function readingSeconds(text, beatDuration) {
  const count = words(text).length;
  if (!count) return 0;
  const natural = 0.42 + count / 2.75;
  return Math.min(Math.max(0.72, natural), Math.max(0.72, beatDuration - 0.08));
}

function locationId(value, fallback = 'location.hybrid-workroom') {
  if (value == null || value === '') return fallback;
  return String(value).startsWith('location.') ? value : `location.${value}`;
}

function legacyItem(prop, catalog) {
  const raw = prop.item ?? prop.kind ?? prop.type ?? prop.comicItem ?? prop.id;
  if (catalog.legacyItems.includes(raw)) return raw;
  const alias = ITEM_ALIASES.get(String(raw).toLocaleLowerCase('tr-TR'));
  if (alias) return alias;
  const comic = resolveComicItem(prop.comicItem ?? raw, catalog);
  if (!comic) return 'letter';
  const engine = loadEngineApis();
  const meta = engine.StickComicProps.meta(comic);
  if (!meta.handheld) return 'parcel';
  const box = meta.box ?? [0, 0, 80, 80];
  return Math.max(box[2] ?? 80, box[3] ?? 80) < 70 ? 'vial' : 'letter';
}

function comicIdFor(prop, catalog) {
  return resolveComicItem(prop.comicItem ?? prop.item ?? prop.kind ?? prop.type ?? prop.id, catalog)
    ?? (catalog.legacyItems.includes(prop.item) ? resolveComicItem(prop.item, catalog) : null);
}

function defaultX(index, wide) {
  if (index === 0) return wide ? -450 : -400;
  if (index === 1) return wide ? 450 : 300;
  return (index % 2 === 0 ? -1 : 1) * (wide ? 450 : 400) * Math.ceil(index / 2);
}

function normalizeCast(input, catalog) {
  const wide = normalizeCastList(input.cast).some(({actor}) => isWideActor(actorStyle(actor ?? {}).character, catalog));
  return normalizeCastList(input.cast).map(({index, actor}) => {
    const style = actorStyle(actor);
    if (style.character) style.character = resolveCharacter(style.character, catalog) ?? style.character;
    if (style.mood == null) style.mood = 'calm';
    const facing = actor.facing ?? actor.flip;
    return {
      id: actor.id ?? `actor-${index}`,
      x: asFinite(actor.x, defaultX(index, wide)),
      flip: facing === -1 ? -1 : 1,
      style,
    };
  });
}

function flattenRawActions(beat) {
  const raw = Array.isArray(beat.actions) && beat.actions.length ? beat.actions : [beat];
  return raw.flatMap(action => Array.isArray(action?.parallel) ? action.parallel : [action]);
}

function normalizeAction(raw, beat, index, catalog) {
  let action = raw?.action ?? raw?.type ?? 'wait';
  const out = {...raw, action};
  out.actor = Number.isInteger(out.actor) ? out.actor : 0;
  if (beat.expression != null && out.expression == null) out.expression = beat.expression;
  if (beat.caption != null && out.text == null && index === 0) out.text = beat.caption;
  if (action === 'expression') {
    out.action = 'wait';
    action = 'wait';
  }
  const interaction = action === 'interaction' || action === 'interact'
    ? resolveInteraction(out.motion ?? out.interaction, catalog)
    : resolveInteraction(action, catalog);
  if (interaction && (action === 'interaction' || action === 'interact' || catalog.interactions.includes(action) || catalog.interactionAliases.includes(action))) {
    out.action = 'interaction';
    out.motion = interaction;
  }
  if (out.action === 'gag' && typeof out.motion !== 'string') {
    throw new RangeError(`Bölüm ${beat.id ?? index}: gag motion gerekli`);
  }
  return out;
}

function needsGiveSpacing(beats) {
  return beats.some(beat => flattenRawActions(beat).some(action => action.action === 'give' || action.action === 'receive'));
}

function stageEpisodeCast(sourceCast, beats, catalog) {
  if (needsGiveSpacing(beats)) return {actors: sourceCast, warnings: []};
  const wide = sourceCast.some(actor => isWideActor(actor.style?.character, catalog));
  const staged = stageCast(sourceCast, {warn: false, maxSpan: wide ? 1400 : 1200});
  if (wide) {
    for (let i = 1; i < staged.actors.length; i++) {
      const gap = Math.abs(staged.actors[i].x - staged.actors[i - 1].x);
      if (gap >= 850) continue;
      const direction = staged.actors[i].x >= staged.actors[i - 1].x ? 1 : -1;
      const delta = (850 - gap) / 2;
      staged.actors[i - 1].x -= direction * delta;
      staged.actors[i].x += direction * delta;
    }
  }
  return staged;
}

function followTables(tables, sourceCast, cast) {
  const follow = x => {
    const near = sourceCast.reduce((best, actor, i) =>
      Math.abs(actor.x - x) < Math.abs(sourceCast[best].x - x) ? i : best, 0);
    return x + (cast[near]?.x ?? 0) - (sourceCast[near]?.x ?? 0);
  };
  return Object.fromEntries(Object.entries(tables).map(([name, x]) => [name, typeof x === 'number' ? follow(x) : x]));
}

function keepTablesInReach(tables, props, cast) {
  const next = {...tables};
  for (const prop of props) {
    if (prop.table == null || !Number.isFinite(next[prop.table])) continue;
    const owner = Number.isInteger(prop.actor) ? cast[prop.actor] : cast.reduce((best, actor) =>
      Math.abs(actor.x - next[prop.table]) < Math.abs(best.x - next[prop.table]) ? actor : best, cast[0]);
    const dx = (next[prop.table] - owner.x) * owner.flip;
    if (dx < 280 || dx > 350) next[prop.table] = owner.x + owner.flip * 320;
  }
  return next;
}

function facePartners(cast, commands) {
  for (const command of commands) {
    if (command.action !== 'give' && command.action !== 'interaction') continue;
    if (!Number.isInteger(command.to) || !cast[command.actor] || !cast[command.to]) continue;
    const a = cast[command.actor], b = cast[command.to];
    if (a.flip === b.flip) b.flip = -a.flip;
  }
}

function automaticShot(beat, start, castCount, propIds) {
  const actions = flattenRawActions(beat);
  const primary = actions[0] ?? beat;
  const actor = Number.isInteger(primary.actor) ? primary.actor : 0;
  const prop = primary.prop ?? beat.prop;
  const punchline = Boolean(beat.punchline || beat.punch || PUNCH_ACTIONS.has(primary.action) || primary.action === 'interaction');
  let type = beat.camera?.type ?? beat.camera;
  if (!SHOT_TYPES.has(type)) {
    if (prop && (primary.action === 'take' || primary.action === 'place' || primary.action === 'give' || beat.insert)) type = 'insert';
    else if (primary.action === 'interaction') type = catalogSolo(primary) ? 'medium' : 'two-shot';
    else if (punchline) type = beat.reactionActor != null ? 'reaction' : 'close';
    else if (actions.length > 1 || beat.twoShot) type = 'two-shot';
    else if (primary.action === 'walk') type = 'wide';
    else type = 'medium';
  }
  const shot = {at: start, type, actor};
  if (type === 'two-shot') shot.actors = beat.actors ?? beat.camera?.actors ?? [0, 1].filter(i => i < castCount);
  if (type === 'reaction') shot.actor = Number.isInteger(beat.reactionActor) ? beat.reactionActor : (actor + 1) % castCount;
  if ((type === 'insert' || prop) && propIds.has(prop)) shot.prop = prop;
  if (beat.camera && typeof beat.camera === 'object') {
    for (const key of ['angle', 'transition', 'duration', 'move', 'actors', 'actor', 'prop', 'focus', 'focusProp']) {
      if (beat.camera[key] != null) shot[key] = beat.camera[key];
    }
  }
  return shot;
}

function catalogSolo(action) {
  const catalog = loadCatalog();
  const motion = action.motion ?? action.action;
  return catalog.soloInteractions.includes(motion);
}

function collectAssets(location, locationCues, input) {
  const assets = new Set(input.assetsUsed ?? [
    'character.legacy-directed', 'motion.legacy-continuous-scene',
    'motion.hybrid-contact-plane', 'prop.legacy-letter', 'prop.hybrid-contact-table',
    'material.planks', 'effect.ink', 'effect.lens', 'effect.grade',
  ]);
  assets.add(location);
  for (const cue of locationCues) assets.add(cue.location);
  return [...assets];
}

// The renderer adds the effects a clip needs by itself. Only authored cues go here.
function fxFromBeat(beat, start) {
  const authored = beat.fx == null ? [] : (Array.isArray(beat.fx) ? beat.fx : [beat.fx]);
  return authored.map(cue => typeof cue === 'string'
    ? {at: start, type: cue, actor: beat.actor ?? 0, duration: WORLD_FX.has(cue) ? asFinite(beat.duration, 2.5) : 0.6}
    : {...cue, at: cue.at ?? start + asFinite(cue.delay, 0), actor: cue.actor ?? beat.actor ?? 0,
      duration: cue.duration ?? (WORLD_FX.has(cue.type) ? asFinite(beat.duration, 2.5) : 0.6)});
}

// The camera shakes when something actually lands, not at the start of the line.
function impactsFromBeat(commands, start) {
  const {GagMotions, StickInteractions} = loadEngineApis();
  return commands.flatMap(command => {
    const hit = command.action === 'interaction' ? HARD_INTERACTIONS[command.motion] && StickInteractions.markers(command.motion)[HARD_INTERACTIONS[command.motion]]
      : command.action === 'gag' && HARD_GAGS.has(command.motion) ? GagMotions.markers(command.motion).hit ?? GagMotions.peak(command.motion) : null;
    return hit == null || hit === false ? [] : [{at: start + asFinite(command.delay, 0) + hit * command.duration, duration: .4, strength: .5}];
  });
}

export function compileEpisode(input) {
  const catalog = loadCatalog();
  assertValidEpisode(input, catalog);
  const sourceCast = normalizeCast(input, catalog);
  const beats = input.beats ?? [];
  const staged = stageEpisodeCast(sourceCast, beats, catalog);
  const cast = staged.actors.map(actor => ({...actor, style: {...actor.style}}));
  if (!cast.length) throw new RangeError('Bölüm kadrosu boş');

  const followed = followTables(input.tables ?? {start: -80, finish: -20}, sourceCast, cast);
  const tables = staged.actors.some((actor, index) => actor.x !== sourceCast[index].x)
    ? keepTablesInReach(followed, input.props ?? [], cast)
    : followed;
  const props = (input.props ?? []).map((prop, index) => {
    const comicItem = comicIdFor(prop, catalog);
    return {
      id: String(prop.id ?? `prop-${index + 1}`),
      item: legacyItem(prop, catalog),
      comicItem: comicItem ?? undefined,
      table: prop.actor == null ? (prop.table ?? Object.keys(tables)[index % Math.max(1, Object.keys(tables).length)]) : undefined,
      actor: Number.isInteger(prop.actor) ? prop.actor : undefined,
      weight: asFinite(prop.weight, prop.item === 'parcel' ? .9 : .25),
    };
  });
  const propIds = new Set(props.map(prop => prop.id));
  const actions = [];
  const captions = [];
  const shots = [];
  const beatTimeline = [];
  const lightingCues = [...(input.lightingCues ?? [])].map(cue => ({at: cue.at, preset: cue.preset ?? cue.lighting}));
  const locationCues = [...(input.locationCues ?? [])].map(cue => ({at: cue.at, location: locationId(cue.location)}));
  const fxCues = [...(input.fxCues ?? [])];
  const impacts = [];
  let cursor = 0;
  for (const [index, beat] of beats.entries()) {
    const duration = asFinite(beat.duration, 2.5);
    if (duration <= 0) throw new RangeError(`Bölüm ${beat.id ?? index}: süre pozitif olmalı`);
    const commands = flattenRawActions(beat).map((raw, actionIndex) => {
      const command = normalizeAction(raw, beat, actionIndex, catalog);
      if (command.duration == null) command.duration = duration;
      return command;
    });
    facePartners(cast, commands);
    for (const command of commands) {
      if (command.prop != null && !propIds.has(command.prop)) throw new RangeError(`Bölüm ${beat.id ?? index}: bilinmeyen eşya ${command.prop}`);
      if (command.actor < 0 || command.actor >= cast.length) throw new RangeError(`Bölüm ${beat.id ?? index}: bilinmeyen oyuncu ${command.actor}`);
    }
    const block = commands.length === 1 ? commands[0] : {parallel: commands};
    actions.push(block);
    beatTimeline.push({start: cursor, duration, actions: commands.map(command => ({action: command.action, actor: command.actor, motion: command.motion}))});
    const caption = beat.caption ?? commands.find(command => command.text != null)?.text;
    if (caption) {
      const lineDuration = readingSeconds(caption, duration);
      const start = cursor + Math.max(0, (duration - lineDuration) * .18);
      const end = cursor + Math.max(0.72, Math.min(duration - .04, (duration - lineDuration) * .18 + lineDuration));
      const captionWords = words(caption);
      const explicit = Array.isArray(beat.wordTimings) ? beat.wordTimings : null;
      const timedWords = explicit?.length ? explicit.map((word, wordIndex) => {
        const text = typeof word === 'string' ? word : String(word.text ?? '');
        const localStart = typeof word === 'object' && Number.isFinite(word.start) ? word.start : (duration - (end - start)) * .18 + (end - start) * wordIndex / explicit.length;
        const localEnd = typeof word === 'object' && Number.isFinite(word.end) ? word.end : localStart + (end - start) / explicit.length;
        return {text, start: cursor + Math.max(0, localStart), end: cursor + Math.min(duration, Math.max(localStart, localEnd))};
      }) : captionWords.map((text, wordIndex) => ({
        text, start: start + (end - start) * wordIndex / captionWords.length, end: start + (end - start) * (wordIndex + 1) / captionWords.length,
      }));
      captions.push({start, end, text: caption, speaker: beat.speaker ?? commands.find(command => command.speaker != null)?.speaker, words: timedWords});
    }
    shots.push(automaticShot(beat, cursor, cast.length, propIds));
    if (beat.lighting) lightingCues.push({at: cursor, preset: beat.lighting});
    if (beat.location) locationCues.push({at: cursor, location: locationId(beat.location)});
    fxCues.push(...fxFromBeat(beat, cursor));
    impacts.push(...impactsFromBeat(commands, cursor));
    cursor += duration;
  }

  const firstLighting = input.lighting ?? lightingCues[0]?.preset ?? 'day';
  const firstLocation = locationId(input.location ?? locationCues[0]?.location);
  const plan = {
    actors: cast.map(({x, flip, style}) => ({x, flip, style})),
    tables,
    props,
    actions,
    duration: cursor,
    follow: input.follow ?? true,
    at: input.at ?? {},
  };

  try {
    loadEngineApis().StickScene.compile(plan);
  } catch (error) {
    throw new RangeError(`Derlenen sahne motorda çalışmadı: ${error.message}`);
  }

  const sound = input.sound ?? input.ses ?? null;
  return {
    title: input.title ?? input.id ?? 'İsimsiz bölüm',
    location: firstLocation,
    locationCues,
    camera: input.camera ?? 'cinematic',
    plan,
    showCues: false,
    showTitle: false,
    resolution: input.resolution ?? '1080p',
    lighting: firstLighting,
    lightingCues,
    shots,
    impacts: input.impacts ?? impacts,
    fxCues,
    captions,
    audioFile: null,
    assetsUsed: collectAssets(firstLocation, locationCues, input),
    qualityReview: 'Beat-sheet derleyicisi ile üretildi. Sessiz altyazı kurgusu, kadraj ve temas iki görsel turda kontrol edildi.',
    metadata: {format: 'bolum-v2', id: input.id ?? null, source: input.source ?? null},
    stagingWarnings: staged.warnings ?? [],
    beatTimeline,
    sound,
  };
}

export function compileEpisodeFile(file) {
  return compileEpisode(JSON.parse(fs.readFileSync(file, 'utf8')));
}

export {validateEpisode, assertValidEpisode} from './validate.mjs';
export {loadCatalog} from './engine-catalog.mjs';
export {buildBeatSheetSchema} from './schema.mjs';
