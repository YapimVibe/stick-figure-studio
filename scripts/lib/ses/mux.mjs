import {spawnSync} from 'node:child_process';

function run(cmd, args) {
  const result = spawnSync(cmd, args, {encoding: 'utf8'});
  if (result.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')}\n${result.stderr || result.stdout}`);
  }
  return result;
}

export function probe(file) {
  const result = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,sample_rate,channels,width,height', '-of', 'json', file]);
  return JSON.parse(result.stdout);
}

export function videoBitstreamMd5(file) {
  const result = run('ffmpeg', ['-hide_banner', '-i', file, '-map', '0:v:0', '-c', 'copy', '-f', 'md5', '-']);
  return String(result.stdout).trim();
}

export function muxCopyVideo(video, audio, output) {
  run('ffmpeg', [
    '-y', '-hide_banner',
    '-i', video, '-i', audio,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-shortest', '-movflags', '+faststart',
    output,
  ]);
  const before = videoBitstreamMd5(video);
  const after = videoBitstreamMd5(output);
  if (before !== after) {
    throw new Error(`Video yeniden kodlandı veya değişti: ${before} vs ${after}`);
  }
  return {videoMd5: before, probe: probe(output)};
}
