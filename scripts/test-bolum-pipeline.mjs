import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compileEpisodeFile} from './lib/bolum/compiler.mjs';
import {lintCompiled} from './lib/bolum/pipeline.mjs';
import {buildBeatSheetSchema} from './lib/bolum/schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaPath = path.join(root, 'hybrid/bolumler/beat-sheet.schema.json');
const generated = spawnSync(process.execPath, ['scripts/bolum-schema.mjs', schemaPath], {cwd: root, encoding: 'utf8'});
assert.equal(generated.status, 0, generated.stderr);
const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
assert.deepEqual(schema.$defs.gagMotion.enum, buildBeatSheetSchema().$defs.gagMotion.enum);

const shortBeat = path.join(root, 'hybrid/bolumler/ornek-kisa.beat.json');
assert.ok(fs.existsSync(shortBeat), 'kısa örnek beat sheet yok');
const compiled = compileEpisodeFile(shortBeat);
assert.ok(compiled.plan.duration <= 8, `kısa örnek çok uzun: ${compiled.plan.duration}`);
assert.equal(lintCompiled(compiled).filter(item => item.startsWith('ENVELOPE_FALLBACK')).length, 0);

const invalid = path.join(os.tmpdir(), `bolum-bad-${process.pid}.beat.json`);
fs.writeFileSync(invalid, JSON.stringify({
  cast: [{style: {character: 'genc'}}],
  beats: [{duration: 1.5, actions: [{action: 'gag', motion: 'moonwalk'}]}],
}));
const failed = spawnSync(process.execPath, ['scripts/bolum-compile.mjs', invalid, '--validate'], {cwd: root, encoding: 'utf8'});
assert.notEqual(failed.status, 0);
assert.match(`${failed.stderr}${failed.stdout}`, /moonwalk/);
assert.match(`${failed.stderr}${failed.stdout}`, /jawDrop/);
fs.unlinkSync(invalid);

const pipeline = spawnSync(process.execPath, ['scripts/bolum.mjs', shortBeat, '--compile-only', '--project', 'bolum-ornek-kisa'], {cwd: root, encoding: 'utf8'});
assert.equal(pipeline.status, 0, pipeline.stderr + pipeline.stdout);
assert.ok(fs.existsSync(path.join(root, 'projects/bolum-ornek-kisa/hybrid.json')));
console.log('Bolum pipeline checks passed.');
