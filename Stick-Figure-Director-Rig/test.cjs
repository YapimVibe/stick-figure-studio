const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict'),path=require('node:path');
const base=path.join(__dirname,'../skills/stick-figure/engine/template/web');
const load=f=>fs.readFileSync(f,'utf8');
const c=vm.createContext({});
for(const p of [path.join(base,'lib.js'),path.join(base,'chars.js'),path.join(__dirname,'director-rig.js')])vm.runInContext(load(p),c);
vm.runInContext(`
let captured;
drawStick=(ctx,o)=>captured=o;
let cues=[{at:0,pose:'focus'},{at:1,pose:'surprise'}];
drawDirectedStick(null,{x:450,y:1230,s:540,t:1.2,cues,hands:{R:{x:562,y:1010}},strictContact:true});
let ankle=limbPts(-.055,-.3,-1,...captured.legs.L,.155,.155)[2];
let wrist=limbPts(.1,-.535,1,...ik(1,.1,-.535,...captured.arms.R.ik,.14,.13),.14,.13)[2];
globalThis.proof={ankle,wrist,expected:captured.arms.R.ik,mouth:captured.face.mouth};
`,c);
a(Math.abs(c.proof.ankle[1]+.026)<1e-8);
a(Math.hypot(...c.proof.wrist.map((v,j)=>v-c.proof.expected[j]))<1e-8);
a.equal(c.proof.mouth,'o');
a.throws(()=>vm.runInContext(`drawDirectedStick(null,{x:0,y:0,hands:{R:{x:1e4,y:100}},strictContact:true});`,c),/Unreachable/);
console.log('PASS: floor anchor, fixed-length hand contact, expressive cue, unreachable target guard');
