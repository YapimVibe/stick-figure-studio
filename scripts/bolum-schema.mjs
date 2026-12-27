#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildBeatSheetSchema} from './lib/bolum/schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.resolve(process.argv[2] ?? path.join(root, 'hybrid/bolumler/beat-sheet.schema.json'));
const schema = buildBeatSheetSchema();
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, JSON.stringify(schema, null, 2) + '\n');
console.log(`Schema ${path.relative(root, output)} (${schema.properties.location.enum.length} mekân, ${schema.$defs.gagMotion.enum.length} gag)`);
