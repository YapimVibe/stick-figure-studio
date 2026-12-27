// Existing StickScene plan. This is a test of actual continuous actor-to-actor prop contact, not new animation math.
export const demoPlan={actors:[
  {x:-615,flip:1,style:{character:'teyze',mood:'saskin',outfit:'auntie',hat:'scarf',build:['short','chubby'],cols:['#387a76','#ffe0a9'],vest:'#284d4a'}},
  {x:1475,flip:-1,style:{character:'kral',mood:'gurur',outfit:'king',hat:'crown',build:'chubby',cols:['#9a5644','#f8d8a4'],vest:'#77403a'}},
],tables:{start:320,finish:750},props:[{id:'letter',item:'letter',table:'start',weight:.25}],actions:[{id:'approach',action:'walk',to:'start',watch:'letter'},{id:'get',action:'take',prop:'letter'},{id:'inspect',action:'inspect',expression:'nealaka'},{parallel:[{id:'go',action:'walk',meet:1,text:'Bu mektup sana gelmiş.',watch:1},{actor:1,action:'nod',watch:'letter',delay:.21,duration:1.2}]},{id:'give',action:'give',to:1},{parallel:[{action:'walk',to:-155},{actor:1,action:'inspect',expression:'kahkaha'}]},{actor:1,action:'walk',to:'finish'},{actor:1,id:'put',action:'place',table:'finish'},{actor:1,action:'wave'}],duration:16,at:{'give.contact':8.1,'give.release':8.7},follow:true};
export const defaultScene={title:'Mektubun Teslimi',location:'location.hybrid-workroom',camera:'cinematic',plan:demoPlan,showCues:false,showTitle:false,resolution:'720p',lighting:'day',shots:[],impacts:[],captions:[]};
export const demoScene={
  ...defaultScene,
  lighting:'evening',
  shots:[
    {at:0,type:'wide',angle:-.13},
    {at:1.2,type:'medium',actor:0,prop:'letter',angle:-.085,transition:'glide',duration:.46},
    {at:'get.contact',type:'insert',prop:'letter',angle:.12},
    {at:2.95,type:'close',actor:0,prop:'letter',angle:-.13},
    {at:'go.start',type:'medium',actor:0,prop:'letter',angle:.105},
    {at:'give.start',type:'two-shot',actors:[0,1],prop:'letter',angle:-.02},
    {at:9.65,type:'reaction',actor:1,prop:'letter',angle:.145},
    {at:11.35,type:'medium',actor:1,prop:'letter',angle:.075,transition:'glide',duration:.65},
    {at:'put.start',type:'insert',prop:'letter',angle:-.115},
    {at:'a11.start',type:'medium',actor:1,angle:.14},
  ],
  impacts:[{at:'give.contact',strength:.42,duration:.30}],
  captions:[
    {start:3.67,end:4.86,text:'Bana mı?'},
    {start:6.15,end:6.81,text:'Sana gelmiş.'},
    {start:10.08,end:11.24,text:'Nihayet!'},
  ],
};
export function videoSize(resolution='720p') {
  if (resolution==='720p') return {width:720,height:1280};
  if (resolution==='1080p') return {width:1080,height:1920};
  throw new Error('Çözünürlük 720p veya 1080p olmalı.');
}
export const SCALE=.00216;
export const worldPoint=(x,y,z=.075)=>[x*SCALE,-y*SCALE,z];
// Plan projection is inverted exactly before the original draw routine is called.
export function inverseDrawTransform(ctx,camera,bounds,pixelsPerUnit){ctx.setTransform(pixelsPerUnit,0,0,pixelsPerUnit,-bounds.minX*pixelsPerUnit,-bounds.minY*pixelsPerUnit);ctx.translate(camera.cx,camera.cy);ctx.scale(1/camera.z,1/camera.z);ctx.translate(-540,-960);}

export const LIGHTING_PRESETS = {
  day: {background:'#e4c79f', grade:'day', key:'#ffe1ac', fill:'#cfe3ee', keyIntensity:2.4, fillIntensity:.9},
  evening: {background:'#9c6256', grade:'golden', key:'#ffad68', fill:'#6f668d', keyIntensity:1.65, fillIntensity:.52},
  night: {background:'#08132e', grade:'night', key:'#8ea9ee', fill:'#1b2b58', keyIntensity:.38, fillIntensity:.18},
  dramatic: {background:'#170f1c', grade:'dramatic', key:'#ff704f', fill:'#1b3769', keyIntensity:1.8, fillIntensity:.16},
};
