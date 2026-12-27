// Side/back contact sheets: node skills/stick-figure/engine/tools/view-sheet.cjs [page ...]
// Output: docs/gece/yan-gorunus/<page>.png
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../..');
const {openEngine,testPlan}=require(path.join(root,'Stick-Figure-Director-Rig/kontakt.cjs'));
const out=path.join(root,'docs/gece/yan-gorunus');
const row=(list,key,more='')=>`const N=StickWardrobe.${list};sheet(6,Math.ceil(N.length/3),250,300,(c,i,w,h)=>{const n=N[i>>1];if(!n)return;drawStick(c,{outfit:'tee',${more}${key}:n,view:i%2?'back':'side',x:w/2,y:h+140,s:375,t:.7,shadow:false,mood:'happy'});label(c,n,w/2,h-12,18)},i=>pastel(i>>1))`;
const pages={
  karakterler:()=>{const N=StickWardrobe.characters;sheet(9,7,210,300,(c,i,w,h)=>{const n=N[Math.floor(i/3)];if(!n)return;drawStick(c,{character:n,view:['front','side','back'][i%3],x:w/2,y:h-38,s:205,t:.7,mood:['happy','really','sly','calm'][Math.floor(i/3)%4]});label(c,n,w/2,h-10,16)},i=>pastel(Math.floor(i/3)))},
  donus:()=>{const N=['memur','kiz','kral','nine','ciftci'],V=[{at:.1,view:'side'},{at:.8,view:'back'},{at:1.5,view:'front'}];
    sheet(12,N.length*2,150,215,(c,i,w,h)=>{const r=Math.floor(i/12),k=i%12,t=r%2?.8+k*.034:.1+k*.03;drawStick(c,{character:N[r>>1],views:V,x:w/2,y:h-22,s:155,t,mood:'happy'});label(c,t.toFixed(2),w/2,h-5,12)},i=>pastel(Math.floor(i/12)))},
  yuruyus:()=>{const N=['memur','kral','teyze','doktor','ciftci','ogrenci','nine','patron','kiz','asker'];
    sheet(10,N.length,190,255,(c,i,w,h)=>{const r=Math.floor(i/10),k=i%10,o={character:N[r],view:'side',gait:r===5||r===8?'run':'walk',s:180,t:.9+k*(r===5||r===8?.0676:.104),x:0,y:h-22},m=StickMotion.pose(o);c.translate(w/2-m.x,0);line(c,m.x-200,h-22,m.x+200,h-22,2,'rgba(60,40,20,.35)');drawStick(c,o)},i=>pastel(Math.floor(i/10)))},
  sahneyuruyus:()=>{const N=['genc','sef','hakim','profesor'];
    sheet(12,N.length*2,170,240,(c,i,w,h)=>{const r=Math.floor(i/12),back=r%2,p=StickScene.compile({actors:[{x:0,style:{character:N[r>>1],view:{view:'side',heading:back?-1:1}}}],actions:[{action:'walk',to:back?-900:900}]});const t=p.duration*(.02+.96*(i%12)/11),a=p.sample(t).actors[0];
      c.translate(w/2-a.x*.165,h-24);c.scale(.165,.165);line(c,-3000,0,3000,0,8,'rgba(60,40,20,.35)');for(let x=-1200;x<=1200;x+=100)line(c,x,0,x,14,6,'rgba(60,40,20,.5)');
      drawDirectedStick(c,{hat:'none',belt:false,...a.style,x:a.x,y:0,s:1000,t,sequence:'sceneActor',physics:{pose:a.pose}})},i=>pastel(Math.floor(i/12)))},
  ifadeler:()=>{const N=StickExpressions.names;sheet(8,Math.ceil(N.length/8),220,240,(c,i,w,h)=>{const n=N[i];if(!n)return;drawStick(c,{hair:{type:'short',color:'#6b4a35'},cols:['#d9653f','#d9653f'],belt:false,view:'side',x:w/2-8,y:h+165,s:370,t:.35+i*.04,shadow:false,expression:n});label(c,n,w/2,h-10,18)},pastel)},
  yuz:()=>{const b=StickWardrobe.beards,g=StickWardrobe.glasses,R=[...b.map(x=>({beard:x})),...g.map(x=>({glasses:x})),{nose:'button'},{nose:'big'},{nose:'long'},{beard:'full',expression:'laugh'},{beard:'walrus',expression:'shock'},{patch:{pos:-1}},{hat:'bandana'},{hat:'captain'}];
    sheet(8,3,220,250,(c,i,w,h)=>{const n=R[i];if(!n)return;drawStick(c,{hair:'short',outfit:'tee',view:'side',...n,x:w/2,y:h+130,s:350,t:.7,shadow:false});label(c,Object.values(n).map(x=>x.pos?'patch':x).join(' '),w/2,h-10,17)},pastel)},
  beden:()=>{const N=StickWardrobe.builds;sheet(7,6,200,300,(c,i,w,h)=>{const n=N[i%7],r=Math.floor(i/7),o={build:n,outfit:['tee','tee','suit','suit','auntie','king'][r],view:r%2?'back':'side',hair:'side',x:w/2,y:h-36,s:215,mood:'happy',t:.7};drawStick(c,o);label(c,n,w/2,h-10,17)},pastel)},
  sahne:()=>{const q=structuredClone(window.testPlan);q.follow=true;q.actors[0].style={character:'ogrenci',mood:'happy',view:'side'};q.actors[1].style={character:'kral',view:'side'};const plan=StickScene.compile(q);
    sheet(8,3,270,400,(c,i,w,h)=>{const t=plan.duration*(i+.5)/24;c.translate(0,-50);c.scale(.25,.25);plan.draw(c,t,{drawActor:drawDirectedStick});c.setTransform(1,0,0,1,0,0);label(c,t.toFixed(1),(i%8+.5)*w,(Math.floor(i/8)+1)*h-12,18)})},
  masa:()=>{const A=['cards','dial','phone','circle','gavel','stamp'],N=['ogrenci','doktor','teyze','profesor','hakim','memur'];
    sheet(8,6,230,280,(c,i,w,h)=>{const r=Math.floor(i/8),k=i%8,plan=StickScene.compile({actors:[{x:0,style:{character:N[r],view:k<4?'side':'back'}}],actions:[{action:A[r]}]});c.translate(-55,-60);c.scale(.23,.23);plan.draw(c,plan.duration*(k%4+.6)/4.4,{drawActor:drawDirectedStick})})},
  gag:()=>{const G=GagMotions.names,N=['memur','teyze','kral','ogrenci','ciftci','nine','patron','kiz'];
    sheet(12,Math.ceil(G.length/3),170,220,(c,i,w,h)=>{const g=G[Math.floor(i/4)];if(!g)return;const r=Math.floor(i/4),k=i%4,plan=StickScene.compile({actors:[{x:0,style:{character:N[r%8],view:'side'}}],actions:[{action:'gag',motion:g}]}),t=plan.duration*[.2,.4,.55,.75][k],s=plan.sample(t);
      c.save();c.translate(w/2-s.actors[0].x*.15,h-20);c.scale(.15,.15);drawDirectedStick(c,{hat:'none',belt:false,...s.actors[0].style,x:s.actors[0].x,y:0,s:1000,t:s.source,flip:s.actors[0].flip,sequence:'sceneActor',physics:{pose:s.actors[0].pose}});c.restore();if(!k)label(c,g,w/2,16,14)},i=>pastel(Math.floor(i/4)))},
  jest:()=>{const P=[['wave','wave'],['explain','explain'],['shrug','shrug'],['nod','nod'],['shake','shake'],['inspect','wait']];
    sheet(12,3,180,250,(c,i,w,h)=>{const r=Math.floor(i/12),k=i%12,plan=StickScene.compile({actors:[{x:0,style:{character:['genc','patron','kiz'][r],view:'side'}}],actions:[{action:P[k>>1][1]}]}),t=plan.duration*(k%2?.7:.45),s=plan.sample(t).actors[0];
      c.translate(w/2-10,h-22);c.scale(.175,.175);drawDirectedStick(c,{hat:'none',belt:false,...s.style,x:0,y:0,s:1000,t,sequence:'sceneActor',physics:{pose:s.pose},armInFront:P[k>>1][0]==='wave'})},pastel)},
  sahnedonus:()=>{const plan=StickScene.compile({actors:[{x:-420,style:{character:'genc',mood:'happy',views:[{during:'go',view:'side'},{at:'look.start',view:'back',turn:.4},{during:'leave',view:'side',heading:-1},{at:'leave.end',view:'front'}]}},{x:760,flip:-1,style:{character:'nine',view:'side',views:[{at:'leave.start',view:'front'}]}}],
      actions:[{action:'wave',expression:'happy'},{id:'go',action:'walk',to:60},{id:'look',action:'wait',duration:1},{id:'leave',action:'walk',to:-620},{action:'shrug'}]});
    sheet(8,5,200,250,(c,i,w,h)=>{const A=plan.cues,T=[.3,.8,1.2,A['go.start']-.1,A['go.start'],A['go.start']+.08,A['go.start']+.2,A['go.start']+.5,A['go.start']+.9,A['go.end']-.2,A['go.end'],...[.06,.12,.18,.24,.3,.36,.42,.6,.9].map(v=>A['look.start']+v),...[-.12,-.06,0,.06,.12,.18,.3,.6,.9,1.2,1.5].map(v=>A['leave.start']+v),...[-.1,0,.06,.12,.18,.24,.3,.7,1].map(v=>A['leave.end']+v)],t=T[i];if(t==null)return;
      const s=plan.sample(t);c.save();c.translate(w/2+20-s.actors[0].x*.0-10,h-26);c.scale(.17,.17);c.translate(150,0);
      let n=0;c.save();c.translate(-540,-960);c.restore();for(const a of s.actors)drawDirectedStick(c,{hat:'none',belt:false,...a.style,x:a.x,y:0,s:1000,flip:a.flip,t,time:t,sceneCues:plan.cues,sequence:'sceneActor',physics:{pose:a.pose}});c.restore();label(c,t.toFixed(2),w/2,h-6,13)},pastel)},
  sac:row('hairs','hair'),sapkalar:row('hats','hat',`hair:'curly',`),
  kiyafetler:()=>{const N=StickWardrobe.outfits;sheet(8,4,230,330,(c,i,w,h)=>{const n=N[i>>1];if(!n)return;drawStick(c,{outfit:n,hair:'side',view:i%2?'back':'side',x:w/2,y:h-40,s:265,t:.7,mood:'happy'});label(c,n,w/2,h-10,18)},i=>pastel(i>>1))}
};
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const page=await openEngine(browser);await page.evaluate(p=>{window.testPlan=p},testPlan);
    for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(pages)){
      if(!pages[name])throw Error('Unknown page '+name);
      await page.evaluate(pages[name]);
      const data=await page.evaluate(()=>document.querySelector('#sheet').toDataURL('image/png'));
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));console.log(path.join(out,name+'.png'));
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
