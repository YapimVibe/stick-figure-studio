import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const web=path.join(root,'skills/stick-figure/engine/template/web');
const html=fs.readFileSync(path.join(web,'index.html'),'utf8');
// Read the source-of-truth loader order from the ordinary 2D engine. No copied movement code.
const ordered=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
const excluded=new Set(['env.js','words.js','warp.js','shots.js','main.js']);
const scripts=ordered.filter(f=>!excluded.has(f)&&fs.existsSync(path.join(web,f)));
const output=path.join(root,'hybrid/src/generated/legacy.mjs');
fs.mkdirSync(path.dirname(output),{recursive:true});
// Vendor Matter is a UMD script. Bind its global in the closure so the same physics stays available.
const parts=[];for(const file of scripts){let source=fs.readFileSync(path.join(web,file),'utf8');if(file==='vendor/matter.min.js'){
 parts.push(`const Matter=(()=>{const module={exports:{}}; const exports=module.exports; const define=undefined;\n${source}\nreturn module.exports;})();`);
 }else parts.push(`\n// legacy source ${file}\n${source}`);}
const director=fs.readFileSync(path.join(root,'Stick-Figure-Director-Rig/director-rig.js'),'utf8');
fs.writeFileSync(output,`// Generated from the existing Stick Figure Studio scripts. Do not hand-edit.\nconst Legacy=(()=>{\n${parts.join('\n')}\n${director}\nreturn Object.freeze({StickScene,StickScenePlan,StickSceneMotion,StickCamera,StickPickup,StickStage,StickSequence,StickAct,StickExpressions,StickWardrobe,StickMotion,GagMotions,StickInteractions,StickDesk,StickCast,StickConversation,StickChannels,StickComicProps,StickComicFx,drawStick,drawDirectedStick:globalThis.drawDirectedStick,StickDirection:globalThis.StickDirection});\n})();\nexport default Legacy;\n`);
console.log(`${scripts.length} legacy engine files -> ${path.relative(root,output)}`);

// Bundle static imports so adding a location needs no edit to the renderer.
const locationDir=path.join(root,'hybrid/src/library/locations');
const locationFiles=fs.existsSync(locationDir)
  ? fs.readdirSync(locationDir,{withFileTypes:true})
    .filter(file=>file.isFile()&&/\.mjs$/.test(file.name))
    .filter(file=>fs.readFileSync(path.join(locationDir,file.name),'utf8').includes('export default'))
    .map(file=>file.name).sort()
  : [];
const locationImports=locationFiles.map((file,i)=>`import location${i} from ${JSON.stringify('../library/locations/'+file)};`);
fs.writeFileSync(path.join(path.dirname(output),'locations.mjs'),
  locationImports.join('\n')+'\nexport default ['+locationFiles.map((_,i)=>`location${i}`).join(', ')+'];\n');
