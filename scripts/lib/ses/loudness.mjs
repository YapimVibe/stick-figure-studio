import {spawnSync} from 'node:child_process';
import fs from 'node:fs';

function run(cmd, args) {
  const result = spawnSync(cmd, args, {encoding: 'utf8'});
  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')}\n${result.stderr || result.stdout}`);
  }
  return `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
}

function parseJsonBlob(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error(`loudnorm JSON yok:\n${text}`);
  return JSON.parse(text.slice(start, end + 1));
}

export function measureLoudness(file) {
  const loud = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const volume = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-']);
  const ebu = run('ffmpeg', ['-hide_banner', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const measured = parseJsonBlob(loud);
  const maxVolume = Number((volume.match(/max_volume:\s*([-\d.]+)/) ?? [])[1]);
  const meanVolume = Number((volume.match(/mean_volume:\s*([-\d.]+)/) ?? [])[1]);
  const integrated = Number((ebu.match(/Integrated loudness:[\s\S]*?I:\s*([-\d.]+)\s*LUFS/) ?? [])[1]);
  const truePeak = Number((ebu.match(/True peak:[\s\S]*?Peak:\s*([-\d.]+)\s*dBFS/) ?? [])[1]);
  return {
    input_i: Number(measured.input_i),
    input_tp: Number(measured.input_tp),
    input_lra: Number(measured.input_lra),
    input_thresh: Number(measured.input_thresh),
    target_offset: Number(measured.target_offset),
    max_volume: maxVolume,
    mean_volume: meanVolume,
    integrated_lufs: Number.isFinite(integrated) ? integrated : Number(measured.input_i),
    true_peak_dbfs: Number.isFinite(truePeak) ? truePeak : Number(measured.input_tp),
    raw: {loudnorm: measured},
  };
}

export function normalizeLoudness(input, output, targetI = -14) {
  const first = measureLoudness(input);
  const filter = [
    `loudnorm=I=${targetI}:TP=-1.5:LRA=11`,
    `measured_I=${first.input_i}`,
    `measured_TP=${first.input_tp}`,
    `measured_LRA=${first.input_lra}`,
    `measured_thresh=${first.input_thresh}`,
    `offset=${first.target_offset}`,
    'linear=true',
    'print_format=summary',
  ].join(':');
  run('ffmpeg', ['-y', '-hide_banner', '-i', input, '-af', filter, '-ar', '48000', '-ac', '2', output]);
  const after = measureLoudness(output);
  if (after.max_volume >= 0) {
    throw new Error(`Kırpılma: max_volume=${after.max_volume} dB (${output})`);
  }
  return {before: first, after, targetI};
}

export function writeReport(file, report) {
  fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
}
