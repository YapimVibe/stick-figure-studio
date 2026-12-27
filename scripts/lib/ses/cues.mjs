const GAG_PEAK = {
  surpriseJump: 0.51, jawDrop: 0.34, freeze: 0.2, point: 0.4, beg: 0.5,
  laughFall: 1.36, panicRun: 0.2, slipFall: 0.82, facepalm: 0.36, victoryDance: 0.32,
  shrug: 0.32, tiptoeSneak: 0.21, sobbing: 0.7, stompAngry: 0.52, wave: 0.36, faint: 1.62,
};

const GAG_SFX = {
  surpriseJump: [{sfx: 'boing', gain: 0.85}, {sfx: 'gasp', at: 0.08, gain: 0.45}],
  jawDrop: [{sfx: 'gasp', gain: 0.7}, {sfx: 'slideWhistleDown', at: 0.06, gain: 0.42}],
  freeze: [{sfx: 'recordScratch', gain: 0.62}],
  point: [{sfx: 'pop', gain: 0.7}],
  beg: [{sfx: 'sadTrombone', gain: 0.38}],
  laughFall: [{sfx: 'fall', gain: 0.9}],
  panicRun: [{sfx: 'footsteps', gain: 0.7, opts: {count: 8, gap: 0.18}}],
  slipFall: [{sfx: 'slip', gain: 0.8}, {sfx: 'thud', at: 0.28, gain: 0.9}],
  facepalm: [{sfx: 'pop', gain: 0.45}, {sfx: 'thud', at: 0.04, gain: 0.35}],
  victoryDance: [{sfx: 'sparkle', gain: 0.7}],
  shrug: [{sfx: 'pop', gain: 0.4}],
  tiptoeSneak: [{sfx: 'tiptoeRun', gain: 0.75, opts: {count: 8, gap: 0.2}}],
  sobbing: [{sfx: 'sadTrombone', gain: 0.5}],
  stompAngry: [{sfx: 'thud', gain: 0.85}, {sfx: 'thud', at: 0.55, gain: 0.7, opts: {seed: 2}}],
  wave: [{sfx: 'sparkle', gain: 0.35}],
  faint: [{sfx: 'slideWhistleDown', gain: 0.4}, {sfx: 'thud', at: 0.1, gain: 0.95}],
};

const ACTION_SFX = {
  walk: [{sfx: 'footsteps', gain: 0.55, opts: {count: 5, gap: 0.32}}],
  take: [{sfx: 'pop', gain: 0.55}],
  give: [{sfx: 'pop', gain: 0.5}, {sfx: 'ding', at: 0.35, gain: 0.4}],
  place: [{sfx: 'thud', gain: 0.4}],
  inspect: [{sfx: 'ding', gain: 0.35}],
  wait: [],
  wave: [{sfx: 'sparkle', gain: 0.3}],
  nod: [{sfx: 'pop', gain: 0.25}],
  shake: [{sfx: 'pop', gain: 0.28}],
  explain: [],
  shrug: [{sfx: 'pop', gain: 0.35}],
};

const ACTOR_PITCH = [196, 294, 247, 349, 220, 330];
const VOICES = {
  narrator: {id: 'narrator', pitch: 165, gain: 0.72},
  whisper: {id: 'whisper', pitch: 430, gain: 0.48},
  kablo: {id: 'kablo', pitch: 512, gain: 0.7},
  telefon: {id: 'telefon', pitch: 468, gain: 0.5},
};

function actorVoice(actor) {
  const index = Number.isInteger(actor) ? actor : 0;
  return {id: `actor-${index}`, pitch: ACTOR_PITCH[index % ACTOR_PITCH.length], gain: 0.78};
}

function flattenActions(block) {
  if (!block) return [];
  if (Array.isArray(block.parallel)) return block.parallel.flatMap(flattenActions);
  return [block];
}

function beatWindows(config) {
  const duration = config.plan?.duration ?? config.duration ?? 0;
  const shots = Array.isArray(config.shots) ? [...config.shots].sort((a, b) => a.at - b.at) : [];
  const actions = config.plan?.actions ?? config.actions ?? [];
  if (shots.length) {
    return shots.map((shot, i) => ({
      index: i,
      start: shot.at,
      end: shots[i + 1]?.at ?? duration,
      shot,
      actions: flattenActions(actions[i]),
    }));
  }
  if (Array.isArray(config.beats)) {
    let cursor = 0;
    return config.beats.map((beat, i) => {
      const start = cursor;
      cursor += beat.duration ?? 2.5;
      return {index: i, start, end: cursor, shot: beat.camera ?? {}, actions: flattenActions(beat.actions?.[0] ? {parallel: beat.actions} : beat)};
    });
  }
  let cursor = 0;
  const fallback = duration / Math.max(1, actions.length);
  return actions.map((block, i) => {
    const start = cursor;
    cursor += fallback;
    return {index: i, start, end: cursor, shot: {}, actions: flattenActions(block)};
  });
}

function captionForBeat(captions, beat) {
  return (captions ?? []).find(line => line.start >= beat.start - 0.05 && line.start < beat.end - 0.02)
    ?? (captions ?? []).find(line => line.start < beat.end && line.end > beat.start);
}

export function voiceForCaption(text, actor) {
  const line = String(text ?? '');
  if (/fısıld/i.test(line) || /telefon/i.test(line) && /ölüyorum/i.test(line)) return VOICES.whisper;
  if (/kablo/i.test(line) && /(diyor|itiraf|şart|gülüm)/i.test(line)) return VOICES.kablo;
  if (/(dedi|sordu|diye ekledi|diyor)/i.test(line)) return actorVoice(actor);
  if (/:\s/.test(line) && /(şart|diyor|dedi)/i.test(line)) return actorVoice(actor);
  return VOICES.narrator;
}

function talkCues(caption, voice) {
  const cues = [];
  const text = String(caption.text ?? '');
  const start = caption.start;
  const end = caption.end;
  const span = Math.max(0.2, end - start);
  const tokens = text.split(/(\s+|[.,!?;:]+)/u).filter(Boolean);
  const syllables = [];
  for (const token of tokens) {
    if (/^\s+$/u.test(token)) continue;
    if (/^[.,!?;:]+$/u.test(token)) {
      syllables.push({pause: token.includes('.') || token.includes('!') || token.includes('?') ? 0.12 : 0.06});
      continue;
    }
    const parts = token.split(/[aeıioöuüAEIİOÖUÜ]/u).length;
    const n = Math.max(1, Math.min(4, parts));
    for (let i = 0; i < n; i++) syllables.push({pause: 0});
  }
  const spoken = syllables.filter(s => !s.pause).length || 1;
  const pauseTime = syllables.reduce((s, x) => s + (x.pause || 0), 0);
  const step = Math.max(0.07, Math.min(0.12, (span - pauseTime) / spoken));
  let t = start + 0.02;
  let seed = 0;
  for (const syl of syllables) {
    if (syl.pause) {
      t += syl.pause;
      continue;
    }
    if (t > end - 0.03) break;
    cues.push({
      t, sfx: 'talkBlip', bus: 'talk', gain: voice.gain,
      opts: {pitch: voice.pitch * (0.97 + (seed % 5) * 0.012), dur: Math.min(0.08, step * 0.85), seed},
      voice: voice.id, reason: 'caption',
    });
    t += step;
    seed += 1;
  }
  return cues;
}

function keywordSfx(text, start) {
  const line = String(text ?? '').toLocaleLowerCase('tr-TR');
  const extra = [];
  if (/kapı/.test(line)) extra.push({t: start + 0.35, sfx: 'door', bus: 'sfx', gain: 0.55, reason: 'keyword-door'});
  if (/düdük/.test(line)) extra.push({t: start + 0.15, sfx: 'whistle', bus: 'sfx', gain: 0.7, reason: 'keyword-whistle'});
  if (/suya sok|herkes atladı/.test(line)) extra.push({t: start + 0.45, sfx: 'splash', bus: 'sfx', gain: 0.55, reason: 'keyword-splash'});
  if (/tribün|rekor|çılgın/.test(line)) extra.push({t: start + 0.2, sfx: 'crowd', bus: 'sfx', gain: 0.5, reason: 'keyword-crowd'});
  if (/yüzde bir|ölüyorum|şarj olmuyor/.test(line)) extra.push({t: start + 0.55, sfx: 'ding', bus: 'sfx', gain: 0.4, reason: 'keyword-alert'});
  if (/sabaha kadar/.test(line)) extra.push({t: start + 0.4, sfx: 'snore', bus: 'sfx', gain: 0.45, opts: {cycles: 2}, reason: 'keyword-snore'});
  return extra;
}

function applyOverrides(cues, overrides = {}) {
  let next = cues.map(cue => ({...cue}));
  if (Array.isArray(overrides.remove)) {
    for (const rule of overrides.remove) {
      next = next.filter(cue => {
        if (rule.sfx && cue.sfx !== rule.sfx) return true;
        if (rule.reason && cue.reason !== rule.reason) return true;
        if (rule.near != null && Math.abs(cue.t - rule.near) > (rule.window ?? 0.2)) return true;
        return false;
      });
    }
  }
  if (Array.isArray(overrides.mute)) {
    const muted = new Set(overrides.mute);
    next = next.filter(cue => !muted.has(cue.sfx) && !muted.has(cue.bus));
  }
  if (Array.isArray(overrides.cues)) {
    for (const cue of overrides.cues) next.push({bus: cue.sfx === 'talkBlip' ? 'talk' : 'sfx', gain: 0.7, reason: 'override', ...cue});
  }
  next.sort((a, b) => a.t - b.t || String(a.sfx).localeCompare(String(b.sfx)));
  return next;
}

export function deriveCueSheet(config, overrides = {}) {
  const duration = config.plan?.duration ?? config.duration ?? 0;
  const captions = config.captions ?? [];
  const beats = beatWindows(config);
  const cues = [];

  for (const beat of beats) {
    const caption = captionForBeat(captions, beat);
    const primary = beat.actions[0] ?? {};
    if (beat.start > 0.02) {
      cues.push({
        t: beat.start, sfx: 'whooshCut', bus: 'sfx', gain: 0.38, pan: beat.index % 2 ? 0.2 : -0.2,
        reason: 'camera-cut', shot: beat.shot?.type ?? null,
      });
    }
    for (const action of beat.actions) {
      if (action.action === 'gag' && action.motion) {
        const peak = GAG_PEAK[action.motion] ?? 0.3;
        const mapped = GAG_SFX[action.motion] ?? [{sfx: 'pop', gain: 0.4}];
        for (const item of mapped) {
          cues.push({
            t: beat.start + peak + (item.at ?? 0),
            sfx: item.sfx, bus: 'sfx', gain: item.gain ?? 0.7, opts: item.opts,
            actor: action.actor, motion: action.motion, reason: 'gag',
          });
        }
      } else if (ACTION_SFX[action.action]) {
        for (const item of ACTION_SFX[action.action]) {
          cues.push({
            t: beat.start + 0.18 + (item.at ?? 0),
            sfx: item.sfx, bus: 'sfx', gain: item.gain ?? 0.5, opts: item.opts,
            actor: action.actor, action: action.action, reason: 'action',
          });
        }
      }
    }
    if (caption) {
      const voice = voiceForCaption(caption.text, primary.actor);
      cues.push(...talkCues(caption, voice));
      cues.push(...keywordSfx(caption.text, caption.start));
    }
  }

  for (const cue of config.lightingCues ?? []) {
    if (cue.at > 0.05) cues.push({t: cue.at, sfx: 'sparkle', bus: 'sfx', gain: 0.32, reason: 'lighting'});
  }
  for (const cue of config.locationCues ?? []) {
    if (cue.at > 0.05) cues.push({t: cue.at, sfx: 'whooshCut', bus: 'sfx', gain: 0.42, reason: 'location'});
  }

  const music = overrides.music ?? config.audio?.music ?? null;
  return {
    duration,
    music,
    voices: VOICES,
    cues: applyOverrides(cues, overrides),
  };
}
