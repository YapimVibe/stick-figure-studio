#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deriveCueSheet} from './lib/ses/cues.mjs';
import {findOverrides, latestHybridVideo, loadEpisodeConfig} from './lib/ses/episode.mjs';
import {normalizeLoudness, writeReport} from './lib/ses/loudness.mjs';
import {mixCueSheet} from './lib/ses/mix.mjs';
import {musicForEpisode} from './lib/ses/music.mjs';
import {muxCopyVideo, probe} from './lib/ses/mux.mjs';
import {writeWav} from './lib/ses/wav.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  if (i < 0) return fallback;
  return process.argv[i + 1] ?? fallback;
}

function usage() {
  console.log(`Kullanım:
  node scripts/ses.mjs cues --project bolum-k16-01 [--overrides file.json]
  node scripts/ses.mjs mix --project bolum-k16-01 [--video path] [--overrides file.json] [--out path]
  node scripts/ses.mjs mix --config projects/bolum-k16-01/config.json --video path --out path`);
}

function resolveProject() {
  const project = arg('--project');
  if (project) return path.isAbsolute(project) ? project : path.join(root, 'projects', project);
  const config = arg('--config');
  if (config) return path.dirname(path.resolve(config));
  throw new Error(' --project veya --config gerekli');
}

function main() {
  const cmd = process.argv[2];
  if (!cmd || cmd === '-h' || cmd === '--help') {
    usage();
    process.exit(cmd ? 0 : 1);
  }
  const projectDir = resolveProject();
  const {file: configFile, config} = loadEpisodeConfig(projectDir, arg('--config') ? path.resolve(arg('--config')) : null);
  const {file: overrideFile, overrides} = findOverrides(projectDir, arg('--overrides') ? path.resolve(arg('--overrides')) : null);
  const sheet = deriveCueSheet(config, overrides);
  if (!sheet.music) sheet.music = musicForEpisode(config);

  if (cmd === 'cues') {
    const out = arg('--out') ?? path.join(projectDir, 'ses-cues.json');
    fs.writeFileSync(out, JSON.stringify({config: configFile, overrides: overrideFile, ...sheet}, null, 2) + '\n');
    console.log(`Cue sheet ${sheet.cues.length} işaret → ${out}`);
    return;
  }

  if (cmd !== 'mix') {
    usage();
    process.exit(1);
  }

  const latest = arg('--video') ? {video: path.resolve(arg('--video')), dir: path.dirname(path.resolve(arg('--video'))), stamp: null} : latestHybridVideo(projectDir);
  const videoInfo = probe(latest.video);
  const videoDur = Number(videoInfo.format?.duration ?? sheet.duration);
  sheet.duration = Math.min(sheet.duration || videoDur, videoDur);

  const mixed = mixCueSheet(config, sheet);
  const outVideo = arg('--out') ?? path.join(latest.dir, 'hybrid-ses.mp4');
  const outDir = path.dirname(outVideo);
  fs.mkdirSync(outDir, {recursive: true});
  const rawWav = path.join(outDir, 'hybrid-ses-raw.wav');
  const normWav = path.join(outDir, 'hybrid-ses.wav');
  const cueFile = path.join(outDir, 'hybrid-ses-cues.json');
  const reportFile = path.join(outDir, 'hybrid-ses-loudness.json');

  writeWav(rawWav, mixed.mix);
  const loudness = normalizeLoudness(rawWav, normWav, -14);
  const muxed = muxCopyVideo(latest.video, normWav, outVideo);
  const report = {
    project: path.basename(projectDir),
    config: configFile,
    overrides: overrideFile,
    videoIn: latest.video,
    videoOut: outVideo,
    wav: normWav,
    duration: sheet.duration,
    music: mixed.music,
    cueCount: sheet.cues.length,
    talkCues: sheet.cues.filter(c => c.bus === 'talk' || c.sfx === 'talkBlip').length,
    sfxCues: sheet.cues.filter(c => c.bus !== 'talk' && c.sfx !== 'talkBlip').length,
    peakBeforeLimit: mixed.peak,
    loudness,
    videoCopyMd5: muxed.videoMd5,
    streams: muxed.probe.streams,
  };
  fs.writeFileSync(cueFile, JSON.stringify({...sheet, rendered: mixed.cues.length}, null, 2) + '\n');
  writeReport(reportFile, report);
  fs.unlinkSync(rawWav);
  console.log(JSON.stringify({
    out: outVideo,
    wav: normWav,
    cues: report.cueCount,
    talk: report.talkCues,
    sfx: report.sfxCues,
    music: report.music,
    lufs: loudness.after.integrated_lufs,
    max_volume: loudness.after.max_volume,
    true_peak: loudness.after.true_peak_dbfs,
  }, null, 2));
}

main();
