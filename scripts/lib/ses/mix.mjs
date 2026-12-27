import {lookAheadLimit, mixInto, peakOf, silence} from './dsp.mjs';
import {loopMusic, musicForEpisode} from './music.mjs';
import {renderSfx} from './sfx.mjs';

function outSr(buf) {
  return buf.sr;
}

function envelopeFromTalk(talk, attack = 0.04, release = 0.16) {
  const n = talk.l.length;
  const env = new Float32Array(n);
  const a = Math.exp(-1 / (attack * talk.sr));
  const r = Math.exp(-1 / (release * talk.sr));
  let y = 0;
  for (let i = 0; i < n; i++) {
    const x = Math.max(Math.abs(talk.l[i]), Math.abs(talk.r[i]));
    y = x > y ? x + (y - x) * a : x + (y - x) * r;
    env[i] = y;
  }
  return env;
}

export function mixCueSheet(config, sheet, {musicGain = 0.92, sfxGain = 0.95, talkGain = 0.72} = {}) {
  const duration = sheet.duration;
  const musicName = sheet.music || musicForEpisode(config);
  const music = loopMusic(musicName, duration);
  const sfx = silence(duration);
  const talk = silence(duration);
  const rendered = [];

  for (const cue of sheet.cues) {
    const buf = renderSfx(cue.sfx, cue.opts ?? {});
    const dest = cue.bus === 'talk' || cue.sfx === 'talkBlip' ? talk : sfx;
    const gain = (cue.gain ?? 0.7) * (dest === talk ? talkGain : sfxGain);
    mixInto(dest, buf, cue.t, gain, cue.pan ?? 0);
    rendered.push({...cue, dur: buf.l.length / buf.sr});
  }

  const env = envelopeFromTalk(talk);
  const fadeN = Math.round(0.35 * outSr(music));
  const out = silence(duration);
  for (let i = 0; i < out.l.length; i++) {
    const duck = 1 - 0.48 * Math.min(1, env[i] / 0.07);
    let edge = 1;
    if (i < fadeN) edge = i / fadeN;
    if (i > out.l.length - fadeN) edge = (out.l.length - i) / fadeN;
    const mg = musicGain * duck * edge;
    out.l[i] = music.l[i] * mg + sfx.l[i] + talk.l[i];
    out.r[i] = music.r[i] * mg + sfx.r[i] + talk.r[i];
  }
  lookAheadLimit(out, 0.89);
  return {
    mix: out,
    stems: {music, sfx, talk},
    music: musicName,
    peak: peakOf(out),
    cues: rendered,
  };
}
