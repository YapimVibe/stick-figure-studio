import fs from 'node:fs';

export function encodeWav(buf) {
  const n = buf.l.length;
  const dataBytes = n * 4;
  const out = Buffer.alloc(44 + dataBytes);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataBytes, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(buf.sr, 24);
  out.writeUInt32LE(buf.sr * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(dataBytes, 40);
  let o = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, buf.l[i]));
    const r = Math.max(-1, Math.min(1, buf.r[i]));
    out.writeInt16LE(Math.round(l * 32767), o);
    out.writeInt16LE(Math.round(r * 32767), o + 2);
    o += 4;
  }
  return out;
}

export function writeWav(file, buf) {
  fs.writeFileSync(file, encodeWav(buf));
}

export function readWav(file) {
  const data = fs.readFileSync(file);
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error(`WAV değil: ${file}`);
  }
  let offset = 12;
  let sr = 48000;
  let channels = 2;
  let bits = 16;
  let pcm = null;
  while (offset + 8 <= data.length) {
    const id = data.toString('ascii', offset, offset + 4);
    const size = data.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === 'fmt ') {
      channels = data.readUInt16LE(start + 2);
      sr = data.readUInt32LE(start + 4);
      bits = data.readUInt16LE(start + 14);
    } else if (id === 'data') {
      pcm = data.subarray(start, start + size);
    }
    offset = start + size + (size % 2);
  }
  if (!pcm) throw new Error(`WAV data yok: ${file}`);
  if (bits !== 16) throw new Error(`Yalnız 16-bit PCM desteklenir: ${file}`);
  const frames = Math.floor(pcm.length / (channels * 2));
  const l = new Float32Array(frames);
  const r = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    const base = i * channels * 2;
    l[i] = pcm.readInt16LE(base) / 32768;
    r[i] = channels > 1 ? pcm.readInt16LE(base + 2) / 32768 : l[i];
  }
  return {sr, l, r};
}
