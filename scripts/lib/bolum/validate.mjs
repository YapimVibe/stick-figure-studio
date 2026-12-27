import {listNames, loadCatalog, resolveCharacter, resolveComicItem, resolveInteraction} from './engine-catalog.mjs';

const FACE_KEYS = {
  eyes: 'eyes', brows: 'brows', nose: 'noses', noses: 'noses', mouth: 'mouths', mouths: 'mouths',
  head: 'heads', heads: 'heads', ears: 'ears', marks: 'marks', iris: 'irises', irises: 'irises',
};

function push(errors, path, message, valid) {
  errors.push(valid?.length ? `${path}: ${message} Geçerli adlar: ${listNames(valid)}` : `${path}: ${message}`);
}

function known(value, names) {
  return typeof value === 'string' && names.includes(value);
}

function partName(value) {
  if (value == null || value === false || value === 'none') return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && typeof value.type === 'string') return value.type;
  return undefined;
}

function checkName(errors, path, value, names, label) {
  const name = partName(value);
  if (name == null) return;
  if (name === undefined) {
    push(errors, path, `${label} bir ad veya {type} nesnesi olmalı.`);
    return;
  }
  if (!known(name, names)) push(errors, path, `bilinmeyen ${label} "${name}".`, names);
}

function checkExpression(errors, path, value, catalog) {
  if (value == null) return;
  if (!known(value, catalog.expressions)) push(errors, path, `bilinmeyen ifade "${value}".`, catalog.expressions);
}

function checkView(errors, path, value, catalog) {
  if (value == null) return;
  if (typeof value === 'object') {
    checkView(errors, `${path}.view`, value.view, catalog);
    if (value.heading != null && value.heading !== 1 && value.heading !== -1) {
      push(errors, `${path}.heading`, 'heading 1 veya -1 olmalı.');
    }
    return;
  }
  if (!known(value, catalog.views)) push(errors, path, `bilinmeyen görünüm "${value}".`, catalog.views);
}

function checkFace(errors, path, face, catalog) {
  if (face == null) return;
  if (typeof face !== 'object' || Array.isArray(face)) {
    push(errors, path, 'face bir nesne olmalı.');
    return;
  }
  if (face.seed != null && !Number.isFinite(face.seed)) push(errors, `${path}.seed`, 'seed sayı olmalı.');
  if (face.preset != null && !known(face.preset, catalog.faceParts.presets)) {
    push(errors, `${path}.preset`, `bilinmeyen yüz preset "${face.preset}".`, catalog.faceParts.presets);
  }
  for (const [key, listName] of Object.entries(FACE_KEYS)) {
    if (face[key] == null) continue;
    const values = Array.isArray(face[key]) ? face[key] : [face[key]];
    for (const [index, value] of values.entries()) {
      const itemPath = Array.isArray(face[key]) ? `${path}.${key}[${index}]` : `${path}.${key}`;
      if (key === 'iris' || key === 'irises') {
        if (typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) continue;
      }
      checkName(errors, itemPath, value, catalog.faceParts[listName], key);
    }
  }
}

function checkCarry(errors, path, carry, catalog) {
  if (carry == null || carry === false) return;
  if (carry === true || carry === 'bavul') return;
  const item = typeof carry === 'object' ? carry.item : carry;
  if (typeof item !== 'string' || (!catalog.carryItems.includes(item) && !resolveComicItem(item, catalog))) {
    push(errors, path, `bilinmeyen elde tutulan eşya "${item}".`, catalog.carryItems);
  }
  if (typeof carry === 'object' && carry.hand != null && carry.hand !== 'L' && carry.hand !== 'R') {
    push(errors, `${path}.hand`, 'hand L veya R olmalı.');
  }
}

function checkHeld(errors, path, held, catalog) {
  if (held == null || held === false || held === 'none') return;
  const entries = typeof held === 'string' || held?.type ? [['R', held]] : Object.entries(held);
  for (const [hand, value] of entries) {
    if (hand !== 'L' && hand !== 'R' && typeof held === 'object' && !held.type) {
      push(errors, path, 'held L/R anahtarları veya bir eşya adı olmalı.');
      continue;
    }
    checkCarry(errors, `${path}.${hand}`, value, catalog);
  }
}

function normalizeCastList(cast) {
  if (Array.isArray(cast)) return cast.map((actor, index) => ({index, actor}));
  if (cast && typeof cast === 'object') {
    return Object.entries(cast).map(([id, actor], index) => ({index, actor: {id, ...actor}}));
  }
  return [];
}

function actorStyle(actor) {
  const style = {...(actor.style ?? {})};
  for (const key of ['character', 'mood', 'expression', 'face', 'view', 'views', 'hat', 'hair', 'glasses', 'outfit', 'build', 'carry', 'held', 'beard', 'gear', 'size', 'stand', 'color', 'accent']) {
    if (actor[key] != null && style[key] == null) style[key] = actor[key];
  }
  return style;
}

function checkStyle(errors, path, style, catalog) {
  if (style.character != null && !resolveCharacter(style.character, catalog)) {
    push(errors, `${path}.character`, `bilinmeyen karakter "${style.character}".`, catalog.characters);
  }
  checkExpression(errors, `${path}.mood`, style.mood, catalog);
  checkExpression(errors, `${path}.expression`, style.expression, catalog);
  checkFace(errors, `${path}.face`, style.face, catalog);
  checkView(errors, `${path}.view`, style.view, catalog);
  if (style.views != null) {
    if (!Array.isArray(style.views)) push(errors, `${path}.views`, 'views bir dizi olmalı.');
    else style.views.forEach((cue, index) => {
      checkView(errors, `${path}.views[${index}]`, cue, catalog);
      if (cue?.turn != null && !(cue.turn >= 0)) push(errors, `${path}.views[${index}].turn`, 'turn 0 veya pozitif saniye olmalı.');
    });
  }
  checkName(errors, `${path}.hat`, style.hat, catalog.hats, 'şapka');
  checkName(errors, `${path}.hair`, style.hair, catalog.hairs, 'saç');
  checkName(errors, `${path}.beard`, style.beard, catalog.beards, 'sakal');
  checkName(errors, `${path}.glasses`, style.glasses, catalog.glasses, 'gözlük');
  checkName(errors, `${path}.outfit`, style.outfit, catalog.outfits, 'kıyafet');
  if (style.build != null) {
    const builds = Array.isArray(style.build) ? style.build : [style.build];
    builds.forEach((build, index) => checkName(errors, `${path}.build[${index}]`, build, catalog.builds, 'beden'));
  }
  checkCarry(errors, `${path}.carry`, style.carry, catalog);
  checkHeld(errors, `${path}.held`, style.held, catalog);
}

function checkLocation(errors, path, value, catalog) {
  if (value == null) return;
  const id = String(value).startsWith('location.') ? value : `location.${value}`;
  if (!catalog.locations.includes(id) && !catalog.locations.includes(value)) {
    push(errors, path, `bilinmeyen mekân "${value}".`, catalog.locations);
  }
}

function checkLighting(errors, path, value, catalog) {
  if (value == null) return;
  if (!known(value, catalog.lighting)) push(errors, path, `bilinmeyen ışık "${value}".`, catalog.lighting);
}

function flattenActions(beat) {
  const raw = Array.isArray(beat.actions) && beat.actions.length ? beat.actions : [beat];
  return raw.flatMap(action => Array.isArray(action?.parallel) ? action.parallel : [action]);
}

function checkAction(errors, path, action, catalog, castCount, propIds) {
  if (!action || typeof action !== 'object') {
    push(errors, path, 'eylem nesnesi gerekli.');
    return;
  }
  const kind = action.action ?? action.type ?? 'wait';
  const interactionName = kind === 'interaction' || kind === 'interact'
    ? (action.motion ?? action.interaction)
    : (catalog.interactions.includes(kind) || catalog.interactionAliases.includes(kind) ? kind : null);
  if (interactionName) {
    const resolved = resolveInteraction(interactionName, catalog);
    if (!resolved) push(errors, `${path}.motion`, `bilinmeyen etkileşim "${interactionName}".`, [...catalog.interactions, ...catalog.interactionAliases]);
    else if (!catalog.soloInteractions.includes(resolved) && action.to == null) {
      push(errors, `${path}.to`, `${resolved} için partner gerekli.`);
    }
  } else if (!catalog.actions.includes(kind)) {
    push(errors, `${path}.action`, `bilinmeyen eylem "${kind}".`, catalog.actions);
  }
  if (kind === 'gag') {
    if (typeof action.motion !== 'string') push(errors, `${path}.motion`, 'gag motion gerekli.', catalog.gagMotions);
    else if (!catalog.gagMotions.includes(action.motion)) push(errors, `${path}.motion`, `bilinmeyen gag motion "${action.motion}".`, catalog.gagMotions);
    if (action.to != null && catalog.gagMotions.includes(action.motion) && !catalog.travellingGags.includes(action.motion)) {
      push(errors, `${path}.to`, `${action.motion} yer değiştirmez. Yürüyen gag: ${listNames(catalog.travellingGags)}`);
    }
  }
  const actor = Number.isInteger(action.actor) ? action.actor : 0;
  if (actor < 0 || actor >= castCount) push(errors, `${path}.actor`, `bilinmeyen oyuncu ${actor}.`);
  const partnerAction = interactionName || kind === 'give' || kind === 'receive';
  if (partnerAction && action.to != null && Number.isInteger(action.to) && (action.to < 0 || action.to >= castCount)) {
    push(errors, `${path}.to`, `bilinmeyen oyuncu ${action.to}.`);
  }
  if (action.meet != null && (!Number.isInteger(action.meet) || action.meet < 0 || action.meet >= castCount)) {
    push(errors, `${path}.meet`, `bilinmeyen oyuncu ${action.meet}.`);
  }
  if (action.prop != null && !propIds.has(action.prop)) push(errors, `${path}.prop`, `bilinmeyen eşya "${action.prop}".`);
  checkExpression(errors, `${path}.expression`, action.expression, catalog);
  checkView(errors, `${path}.view`, action.view, catalog);
}

function checkSound(errors, path, sound, catalog) {
  if (sound == null) return;
  if (typeof sound !== 'object' || Array.isArray(sound)) {
    push(errors, path, 'ses ayarı bir nesne olmalı.');
    return;
  }
  if (sound.music != null && !known(sound.music, catalog.music)) {
    push(errors, `${path}.music`, `bilinmeyen müzik "${sound.music}".`, catalog.music);
  }
  for (const [index, name] of (sound.mute ?? []).entries()) {
    if (!known(name, catalog.sfx)) push(errors, `${path}.mute[${index}]`, `bilinmeyen SFX "${name}".`, catalog.sfx);
  }
  for (const [index, cue] of (sound.cues ?? []).entries()) {
    if (!known(cue?.sfx, catalog.sfx)) push(errors, `${path}.cues[${index}].sfx`, `bilinmeyen SFX "${cue?.sfx}".`, catalog.sfx);
    if (cue?.t != null && !Number.isFinite(cue.t)) push(errors, `${path}.cues[${index}].t`, 't saniye olmalı.');
  }
  for (const [index, rule] of (sound.remove ?? []).entries()) {
    if (rule?.sfx != null && !known(rule.sfx, catalog.sfx)) {
      push(errors, `${path}.remove[${index}].sfx`, `bilinmeyen SFX "${rule.sfx}".`, catalog.sfx);
    }
  }
}

export function validateEpisode(input, catalog = loadCatalog()) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {ok: false, errors: ['Bölüm beat sheet nesnesi gerekli.']};
  }
  const cast = normalizeCastList(input.cast);
  if (!cast.length) push(errors, 'cast', 'kadrosu boş.');
  cast.forEach(({index, actor}) => {
    if (!actor || typeof actor !== 'object') {
      push(errors, `cast[${index}]`, 'oyuncu nesnesi gerekli.');
      return;
    }
    checkStyle(errors, `cast[${index}].style`, actorStyle(actor), catalog);
  });
  const props = input.props ?? [];
  const propIds = new Set();
  props.forEach((prop, index) => {
    const id = String(prop?.id ?? `prop-${index + 1}`);
    if (id.includes('.')) push(errors, `props[${index}].id`, 'eşya kimliği nokta içeremez.');
    propIds.add(id);
    const comic = prop?.comicItem ?? prop?.item ?? prop?.kind ?? prop?.type ?? id;
    if (!resolveComicItem(comic, catalog) && !catalog.legacyItems.includes(comic)) {
      push(errors, `props[${index}]`, `bilinmeyen eşya "${comic}".`, [...catalog.comicItems, ...catalog.legacyItems]);
    }
    if (prop?.comicItem != null && !resolveComicItem(prop.comicItem, catalog)) {
      push(errors, `props[${index}].comicItem`, `bilinmeyen comicItem "${prop.comicItem}".`, catalog.comicItems);
    }
  });
  checkLocation(errors, 'location', input.location, catalog);
  checkLighting(errors, 'lighting', input.lighting, catalog);
  if (input.resolution != null && !catalog.resolutions.includes(input.resolution)) {
    push(errors, 'resolution', `bilinmeyen çözünürlük "${input.resolution}".`, catalog.resolutions);
  }
  for (const [index, cue] of (input.locationCues ?? []).entries()) {
    checkLocation(errors, `locationCues[${index}].location`, cue.location, catalog);
    if (!Number.isFinite(cue.at)) push(errors, `locationCues[${index}].at`, 'at saniye olmalı.');
  }
  for (const [index, beat] of (input.beats ?? []).entries()) {
    for (const [wordIndex, word] of (beat.wordTimings ?? []).entries()) {
      const text = typeof word === 'string' ? word : word?.text;
      if (!text || typeof text !== 'string') push(errors, `beats[${index}].wordTimings[${wordIndex}]`, 'kelime metni gerekli.');
      if (typeof word === 'object' && word.end != null && word.start != null && word.end < word.start) push(errors, `beats[${index}].wordTimings[${wordIndex}]`, 'kelime bitişi başlangıçtan önce olamaz.');
    }
  }
  for (const [index, cue] of (input.lightingCues ?? []).entries()) {
    checkLighting(errors, `lightingCues[${index}].preset`, cue.preset ?? cue.lighting, catalog);
    if (!Number.isFinite(cue.at)) push(errors, `lightingCues[${index}].at`, 'at saniye olmalı.');
  }
  for (const [index, cue] of (input.fxCues ?? []).entries()) {
    if (!known(cue?.type, catalog.fx)) push(errors, `fxCues[${index}].type`, `bilinmeyen efekt "${cue?.type}".`, catalog.fx);
  }
  checkSound(errors, 'sound', input.sound ?? input.ses, catalog);
  const beats = input.beats ?? [];
  if (!beats.length) push(errors, 'beats', 'beat sheet boş.');
  beats.forEach((beat, index) => {
    const path = beat?.id ? `beats.${beat.id}` : `beats[${index}]`;
    if (!beat || typeof beat !== 'object') {
      push(errors, path, 'beat nesnesi gerekli.');
      return;
    }
    if (beat.duration != null && !(beat.duration > 0)) push(errors, `${path}.duration`, 'süre pozitif olmalı.');
    checkExpression(errors, `${path}.expression`, beat.expression, catalog);
    checkLocation(errors, `${path}.location`, beat.location, catalog);
    checkLighting(errors, `${path}.lighting`, beat.lighting, catalog);
    const camera = beat.camera;
    if (typeof camera === 'string' && !catalog.shots.includes(camera)) {
      push(errors, `${path}.camera`, `bilinmeyen plan "${camera}".`, catalog.shots);
    }
    if (camera && typeof camera === 'object') {
      if (camera.type != null && !catalog.shots.includes(camera.type)) {
        push(errors, `${path}.camera.type`, `bilinmeyen plan "${camera.type}".`, catalog.shots);
      }
      if (camera.transition != null && !catalog.transitions.includes(camera.transition)) {
        push(errors, `${path}.camera.transition`, `bilinmeyen geçiş "${camera.transition}".`, catalog.transitions);
      }
      if (camera.focus != null && typeof camera.focus !== 'string' && (typeof camera.focus !== 'object' || !Number.isFinite(camera.focus.x) || !Number.isFinite(camera.focus.y))) {
        push(errors, `${path}.camera.focus`, 'odak x/y veya prop adı olmalı.');
      }
      for (const key of ['prop', 'focusProp', 'focus']) {
        if (typeof camera[key] === 'string' && !propIds.has(camera[key])) push(errors, `${path}.camera.${key}`, `bilinmeyen eşya "${camera[key]}".`, [...propIds]);
      }
      const shown = flattenActions(beat).some(action => action?.prop != null);
      if (camera.type === 'insert' && camera.prop == null && !shown) push(errors, `${path}.camera.prop`, 'insert planı bir eşya kimliği ister.');
      if (camera.move != null && !catalog.cameraMoves.includes(camera.move)) {
        push(errors, `${path}.camera.move`, `bilinmeyen kamera hareketi "${camera.move}".`, catalog.cameraMoves);
      }
    }
    if (beat.fx != null) {
      const cues = Array.isArray(beat.fx) ? beat.fx : [beat.fx];
      cues.forEach((cue, cueIndex) => {
        const type = typeof cue === 'string' ? cue : cue?.type;
        if (!known(type, catalog.fx)) push(errors, `${path}.fx[${cueIndex}]`, `bilinmeyen efekt "${type}".`, catalog.fx);
      });
    }
    flattenActions(beat).forEach((action, actionIndex) => {
      checkAction(errors, `${path}.actions[${actionIndex}]`, action, catalog, cast.length, propIds);
    });
  });
  return {ok: errors.length === 0, errors, catalog};
}

export function assertValidEpisode(input, catalog = loadCatalog()) {
  const result = validateEpisode(input, catalog);
  if (!result.ok) {
    const error = new RangeError(`Bölüm doğrulanamadı (${result.errors.length} hata):\n- ${result.errors.join('\n- ')}`);
    error.errors = result.errors;
    throw error;
  }
  return result;
}

export {normalizeCastList, actorStyle};
