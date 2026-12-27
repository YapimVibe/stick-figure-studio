#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'asset-library/catalog.json'))).assets;
const byId=new Map(catalog.map(a=>[a.id,a]));
const files=[...walk(path.join(root,'hybrid/bolumler')),...walk(path.join(root,'projects'))].filter(f=>/\.(beat\.json|json)$/.test(f));
const usage=new Map(),unknown=[];
function walk(dir){if(!fs.existsSync(dir))return[];const out=[];for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...walk(p));else out.push(p)}return out}
function add(id,file){if(!id)return;const found=byId.has(id)?id:find(id);if(!found){unknown.push({id,file});return}const row=usage.get(found)??{count:0,files:[]};row.count++;if(!row.files.includes(file))row.files.push(file);usage.set(found,row)}
function find(raw){const key=String(raw).replace(/^location\./,'').replace(/^character\./,'').replace(/^motion\./,'').replace(/^prop\./,'').replace(/^effect\./,'');const exact=catalog.find(a=>a.id.endsWith('.'+key));return exact?.id}
for(const file of files){let data;try{data=JSON.parse(fs.readFileSync(file,'utf8'))}catch{continue}const rel=path.relative(root,file);const addObj=(o)=>{const style=o?.style??o;if(style?.character)add(find('character.'+style.character),rel);};for(const a of data.cast??data.plan?.actors??[])addObj(a);if(data.location)add(find(data.location),rel);for(const c of data.locationCues??[])add(find(c.location),rel);for(const b of data.beats??[]){for(const a of b.actions??[]){if(a.motion)add(find('motion.'+a.motion),rel);if(a.type)add(find('effect.'+a.type),rel)}}for(const c of data.fxCues??[])add(find('effect.'+c.type),rel);for(const p of data.props??[])add(find('prop.'+(p.comicItem??p.item??p.type)),rel)}
const unused=catalog.filter(a=>!usage.has(a.id));const repeated=[...usage].filter(([,v])=>v.files.length>1).map(([id,v])=>({id,...v}));
const report={scannedFiles:files.length,catalogAssets:catalog.length,usedAssets:usage.size,unusedAssets:unused.map(a=>a.id),repeatedAssets:repeated,unknown:[...new Map(unknown.map(x=>[x.id+'|'+x.file,x])).values()]};
if(process.argv.includes('--summary')){console.log(`Taranan ${files.length} dosya, kullanılan ${usage.size}/${catalog.length} varlık, tekrar kullanılan ${repeated.length}, eşleşmeyen ${report.unknown.length}.`)}else console.log(JSON.stringify(report,null,2));
