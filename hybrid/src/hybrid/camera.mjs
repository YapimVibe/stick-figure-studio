import {SCALE} from './scene-config.mjs';

const ASPECT = 9 / 16;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const mix = (a, b, u) => a + (b - a) * u;
const smooth = u => u * u * (3 - 2 * u);

export const SHOT_TYPES = ['wide', 'medium', 'close', 'two-shot', 'insert', 'reaction'];
export const TRANSITIONS = ['glide', 'whip', 'iris', 'smash', 'zoomPunch'];
export const CAMERA_MOVES = ['crashZoom', 'slowPush'];

// The original renderer places the head at (0, -765) relative to the
// pelvis transform, with a radius of 190 in StickScene units.
export function headCenter(actor) {
  const { hip, lean } = actor.pose;
  return [actor.x + actor.flip * (hip[0] + 465 * Math.sin(lean)), hip[1] - 465 * Math.cos(lean)];
}

function timeOf(value, plan) {
  const time = typeof value === 'string' ? plan.cues[value] : value;
  if (!Number.isFinite(time) || time < 0) throw new Error(`Geçersiz kamera zamanı: ${value}`);
  return time;
}

function upright(actor) {
  const {pose} = actor;
  return !pose.gag && (pose.gagWeight ?? 0) < .3 && (pose.lie ?? 0) < .2 && Math.abs(pose.lean ?? 0) < .5 && pose.hip[1] < -250;
}

export function frameShot(shot, state, options = {}) {
  const { type, actor, actors, prop, focus, focusProp, angle } = shot;
  const lead = state.actors[actor ?? 0];
  const object = prop === undefined ? undefined : state.props.find(p => p.id === prop);
  const focusObject = typeof focus === 'string' ? state.props.find(p => p.id === focus) : focusProp === undefined ? undefined : state.props.find(p => p.id === focusProp);
  const focusPoint = focusObject ? [...focusObject.center] : focus && typeof focus === 'object' && Number.isFinite(focus.x) && Number.isFinite(focus.y) ? [focus.x, focus.y] : null;
  const selected = type === 'wide' ? state.actors
    : type === 'two-shot' ? (actors ?? [0, 1]).map(i => state.actors[i]).filter(Boolean)
    : type !== 'insert' && lead ? [lead] : [];
  if (!selected.length && type !== 'insert') {
    throw new Error(`Kamera planında karakter bulunamadı: ${type}`);
  }
  if (prop !== undefined && !object) throw new Error(`Kamera nesnesi bulunamadı: ${prop}`);
  if (type === 'insert' && !object) throw new Error('Insert planı bir prop kimliği gerektirir.');

  const xs = [];
  let top = Infinity;
  const wardrobe = options.wardrobe ?? state.wardrobe;
  const box = options.box;
  if (box && type !== 'insert') {
    // Painted extent: bodies of any shape, hats, falls and the props of a clip.
    xs.push(box.left - 45, box.right + 45);
    top = box.top - 70;
  } else for (const a of selected) {
    const [x, y] = headCenter(a);
    let head = 245;
    try {
      const room = wardrobe?.headroom?.(a.style);
      head = Math.max(head, Number(room?.signs ?? room?.hat ?? 245));
    } catch { /* creature styles are allowed to omit wardrobe metadata */ }
    const creatureHeight = Number(a.height ?? a.style?.height ?? 0);
    head = Math.max(head, creatureHeight > 0 ? creatureHeight * .5 + 80 : 0);
    const full = type === 'wide' || type === 'two-shot' || type === 'medium';
    const hands = full ? Object.values(a.pose.arms).map(arm => a.x + a.flip * arm.end[0]) : [];
    xs.push(x - 225, x + 225, ...hands.map(x => x - 65), ...hands.map(x => x + 65));
    top = Math.min(top, y - head);
  }
  if (object) {
    const [x, y] = object.center;
    // The grip span can be tiny, the drawing is not.
    const half = Math.max(object.half, 75);
    xs.push(x - half - 65, x + half + 65);
    const objectHeight = Number(object.height ?? object.radius ?? half * 2);
    top = Math.min(top, y - Math.max(135, objectHeight * .5 + 65));
  }

  const left = Math.min(...xs);
  const right = Math.max(...xs);
  let cx = (left + right) / 2;
  const fit = (right - left) / (ASPECT * .89);
  let cy;
  let height;
  switch (type) {
    case 'wide':
      // Never squash the figures: a wide shot pulls back as far as the cast needs.
      // Keeping the cast close together is a staging job (actor x positions).
      height = Math.max(2050, fit, -top + 420);
      cy = Math.min(-670 - Math.max(0, height - 2200) * .06, top + height * .46);
      break;
    case 'two-shot':
      height = Math.max(1580, fit, -top + 300);
      cy = Math.min(-575, top + height * .43);
      break;
    case 'medium':
      height = Math.max(1450, fit, -top + 300);
      cy = Math.min(-535, top + height * .43);
      break;
    case 'insert':
      height = Math.max(720, fit);
      cy = object.center[1] + 55;
      break;
    default: {
      const [headX, faceY] = headCenter(lead);
      const base = type === 'reaction' ? 1120 : 1250;
      if (box) {
        // A close shot opens up for a wide pose, but only so far. Past that it
        // holds on to the head and lets the far end of the pose go.
        height = clamp(Math.max(base, fit, -top + 60), base, 1900);
        const reach = height * ASPECT / 2 - 260;
        cx = clamp(cx, headX - reach, headX + reach);
        cy = Math.min(top + height * .5, 260 - height * .5);
      } else {
        height = Math.max(base, fit, faceY - top + 480);
        cy = top + height * .5;
      }
    }
  }
  // Vertical video: close is head and chest, medium is head to thighs. A fall,
  // a gag or a lying body keeps the full framing chosen above.
  const tight = {close: 1060, reaction: 960, medium: 1300}[type];
  // A pose or clip that paints much wider than a standing body keeps that room.
  const narrow = !box || box.right - box.left < 980;
  if (tight && lead && !object && narrow && upright(lead)) {
    const [x, y] = headCenter(lead);
    let head = 245;
    try { head = Math.max(head, Number((wardrobe?.headroom?.(lead.style))?.hat ?? 245)); } catch { /* creature */ }
    if (!(Number(lead.height ?? lead.style?.height ?? 0) > 0)) {
      height = tight;
      cx = x;
      // The painted top knows about tall builds and hats that metadata misses.
      cy = Math.min(y - head - 110, box ? box.top - 50 : Infinity) + height * .5;
    }
  }
  // A document or phone in someone's hand is shown with its owner's face.
  const owner = type === 'insert' && object.holders?.length ? state.actors[object.holders[0]] : undefined;
  if (owner) {
    const [x, y] = headCenter(owner);
    const bottom = object.center[1] + 170;
    height = Math.max(960, bottom - (y - 300));
    cx = x * .65 + object.center[0] * .35;
    cy = y - 300 + height * .5;
  }
  if (focusPoint) { cx = focusPoint[0]; cy = focusPoint[1]; }
  return {cx, cy, height, angle: clamp(angle ?? 0, -.17, .17), shotType:type};
}

export function createCameraDirector(plan, props, options = {}) {
  const shots = (props.shots ?? []).map(shot => {
    if (!SHOT_TYPES.includes(shot.type)) throw new Error(`Bilinmeyen plan tipi: ${shot.type}`);
    if (shot.transition && !TRANSITIONS.includes(shot.transition)) throw new Error(`Bilinmeyen geçiş: ${shot.transition}`);
    if (shot.move && !CAMERA_MOVES.includes(shot.move)) throw new Error(`Bilinmeyen kamera hareketi: ${shot.move}`);
    return {...shot, start: timeOf(shot.at ?? 0, plan)};
  }).sort((a, b) => a.start - b.start);
  const impacts = (props.impacts ?? []).map(event => ({
    at: timeOf(event.at, plan),
    duration: clamp(event.duration ?? .32, .1, 1),
    strength: clamp(event.strength ?? .5, 0, 1),
  }));
  const legacy = t => {
    const p = plan.camera(t);
    return {
      cx: p.cx, cy: p.cy, height: 1920 / Math.max(.25, p.z),
      angle: props.camera === 'flat' ? 0 : .075 * Math.sin(t * .55),
    };
  };
  // Extents are sampled on a fixed grid, joined over a second and averaged, so
  // the frame opens before a big move and never jitters. Any frame can be asked alone.
  const RATE = 6, SPAN = 3;
  function extent(index, t, state) {
    if (!options.measure) return undefined;
    const {type, actor, actors} = shots[index];
    if (type === 'insert') return undefined;
    const who = type === 'wide' ? state.actors.map((_, i) => i) : type === 'two-shot' ? actors ?? [0, 1] : [actor ?? 0];
    const first = shots[index].start;
    const last = Math.max(first, Math.min(plan.duration, shots[index + 1]?.start ?? Infinity) - 1 / 30);
    const painted = k => options.measure(who, clamp(k / RATE, first, last));
    const union = k => {
      const boxes = [];
      for (let j = -SPAN; j <= SPAN; j++) boxes.push(painted(k + j));
      const seen = boxes.filter(Boolean);
      return seen.length ? {
        left: Math.min(...seen.map(b => b.left)), right: Math.max(...seen.map(b => b.right)),
        top: Math.min(...seen.map(b => b.top)), bottom: Math.max(...seen.map(b => b.bottom)),
      } : null;
    };
    const total = {left: 0, right: 0, top: 0, bottom: 0};
    let weight = 0;
    const center = t * RATE;
    for (let k = Math.ceil(center - SPAN); k <= center + SPAN; k++) {
      const w = 1 - Math.abs(k - center) / (SPAN + .001), box = union(k);
      if (!box || w <= 0) continue;
      for (const key in total) total[key] += box[key] * w;
      weight += w;
    }
    if (!weight) return undefined;
    for (const key in total) total[key] /= weight;
    return total;
  }
  const at = (index, t, state) => index < 0 ? legacy(t)
    : frameShot(shots[index], state, {...options, box: extent(index, t, state)});
  // Someone who would only be a slice at the edge of a single shot is left out
  // of it. Decided from the first and last frame, so nobody blinks in and out.
  const cropped = new Map();
  function bystanders(index) {
    if (cropped.has(index)) return cropped.get(index);
    const shot = shots[index];
    let out = new Set();
    if (shot && ['close', 'reaction', 'medium', 'insert'].includes(shot.type)) {
      const first = shot.start;
      const last = Math.max(first, Math.min(plan.duration, shots[index + 1]?.start ?? Infinity) - 1 / 30);
      const samples = [first, (first + last) / 2, last].map(t => {
        const state = plan.sample(t);
        return {state, frame: at(index, t, state)};
      });
      samples[0].state.actors.forEach((_, i) => {
        if (shot.type !== 'insert' && i === (shot.actor ?? 0)) return;
        const whole = samples.some(({state, frame}) => {
          if (state.props.some(p => p.id === shot.prop && p.holders?.includes(i))) return true;
          const x = headCenter(state.actors[i])[0];
          return Math.abs(x - frame.cx) + 190 < frame.height * ASPECT / 2;
        });
        if (!whole) out.add(i);
      });
    }
    cropped.set(index, out);
    return out;
  }
  const director = (t, state = plan.sample(t)) => {
    const i = shots.findLastIndex(shot => t >= shot.start);
    const shot = shots[i];
    const frame = at(i, t, state);
    if (shot?.transition === 'glide') {
      const duration = clamp(shot.duration ?? .5, .1, 2);
      const u = smooth(clamp((t - shot.start) / duration, 0, 1));
      if (u < 1) {
        const previous = at(i - 1, t, state);
        for (const key of ['cx', 'cy', 'height', 'angle']) {
          frame[key] = mix(previous[key], frame[key], u);
        }
      }
    }

    const move = shot?.move;
    if (move) {
      const duration = clamp(shot.duration ?? (move === 'slowPush' ? 2.4 : .42), .18, 4);
      const u = smooth(clamp((t - shot.start) / duration, 0, 1));
      frame.height *= move === 'slowPush' ? 1 - .16 * u : 1 - .25 * Math.sin(u * Math.PI);
    }

    let zoom = 0;
    let shakeX = 0;
    let shakeY = 0;
    let roll = 0;
    for (const event of impacts) {
      const d = (t - event.at) / event.duration;
      if (d <= 0 || d >= 1) continue;
      const wave = Math.sin(d * Math.PI * 6) * (1 - d) ** 2 * event.strength;
      zoom += Math.sin(d * Math.PI) * (1 - d) * event.strength * .05;
      shakeX += wave * 26;
      shakeY += wave * -15;
      roll += wave * .019;
    }
    const transition = shot?.transition;
    const transitionDuration = clamp(shot?.duration ?? .5, .1, 1.2);
    const transitionU = smooth(clamp((t - (shot?.start ?? 0)) / transitionDuration, 0, 1));
    if (transition === 'whip') {
      const whip = (1 - transitionU) * (1 - transitionU);
      shakeX += (shot?.angle ?? 1) >= 0 ? whip * 420 : -whip * 420;
      roll += whip * ((shot?.angle ?? 1) >= 0 ? .12 : -.12);
    } else if (transition === 'zoomPunch') {
      frame.height *= 1 - .18 * Math.sin(transitionU * Math.PI);
    } else if (transition === 'smash') {
      frame.height *= 1 - .04 * Math.sin(transitionU * Math.PI);
    }
    return {...frame, height: frame.height * (1 - Math.min(.1, zoom)), shakeX, shakeY, roll, transition, transitionProgress:transitionU};
  };
  director.hidden = t => bystanders(shots.findLastIndex(shot => t >= shot.start));
  return director;
}

export const CAMERA_FOV = 39;

// Position the perspective camera in the same world units as the actors and set.
export function positionStageCamera(camera, frame, t, focus) {
  const distance = frame.height * SCALE / (2 * Math.tan(CAMERA_FOV * Math.PI / 360));
  focus.set((frame.cx + frame.shakeX) * SCALE, -(frame.cy + frame.shakeY) * SCALE, 0);
  camera.position.set(
    focus.x + distance * .075 * Math.sin(t * .55),
    focus.y + .08 + distance * .18,
    distance,
  );
  camera.fov = CAMERA_FOV;
  camera.lookAt(focus);
  camera.rotateZ(frame.roll);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return camera.position.distanceTo(focus);
}
