// Keep Turkish diacritics attached while a name is revealed or typeset again.
const StickLettering=(()=>{
  'use strict';
  const segmenter=new Intl.Segmenter('tr',{granularity:'grapheme'});
  const split=s=>Array.from(segmenter.segment(s.normalize('NFC')),v=>v.segment);
  function compile(kind,{name,word,duration=3,at}){
    const from=split(name),to=kind==='archive'?from:split(word);
    const count=Math.max(from.length,to.length);
    const clock=StickCueClock.bind({duration,cues:{reveal:.22*duration,complete:.84*duration}},at,duration);
    function frame(source){
      const u=source>=.84*duration?1:source<=.22*duration?0:(source/duration-.22)/.62;
      // Limit the lag between neighbouring letters on long names.
      const span=Math.max(.16,1/count);
      const glyphs=Array.from({length:count},(_,i)=>{
        const a=from[i]??'',b=to[i]??'';
        const v=clamp((u-(1-span)*i/Math.max(1,count-1))/span);
        const progress=v*v*(3-2*v);
        return {a,b,progress};
      });
      return {glyphs,u};
    }
    return {clock,frame};
  }
  function draw(c,q){
    const {glyphs,u}=q.lettering,archive=q.kind==='archive';
    c.save();
    c.font='700 100px Lora,serif';c.textAlign='left';c.textBaseline='middle';
    c.fillStyle=q.accent;
    const advance=s=>c.measureText(s).width;
    const widths=glyphs.map(({a,b})=>[advance(a),advance(b)]);
    const total=Math.max(...[0,1].map(k=>widths.reduce((v,p)=>v+p[k],0)));
    const scale=Math.min(archive ? .99:1.18,862/Math.max(1,total));
    const left=540-total*scale/2;
    if(archive){
      const y=1402;
      // Advance the ink along the actual typeset name, including spaces.
      const cursor=left+u*(total*scale+10);
      c.save();c.beginPath();c.rect(left-14,y-94,Math.max(0,cursor-left+14),178);c.clip();
      c.translate(left,y);c.scale(scale,scale);
      if(u>0){
        let x=0;
        for(const [i,g] of glyphs.entries()){c.fillText(g.a,x,0);x+=widths[i][0]}
      }
      c.restore();
      const along=lerp(left-12,left+total*scale+12,u);
      if(u>0)line(c,left-12,1479,along,1479,5,q.accent);
      if(u>0&&u<1){
        c.save();c.globalAlpha*=clamp(Math.min(u,1-u)*14);
        c.translate(along,1479);c.rotate(.51+.04*Math.sin(12*Math.PI*u));
        path(c,[[0,0],[-12,-34],[0,-55],[12,-34]]);fillStroke(c,'#c5923c',3,'#49332c');
        line(c,0,-3,0,-32,2,'#49332c');
        line(c,0,-52,0,-116,20,'#462f28');
        line(c,0,-56,0,-68,22,'#dbb265');
        c.restore();
      }
    }else{
      // Collapse the old face of each type block before the new one opens.
      // Interpolate advances too, so insertions and deletions stay centred.
      const cells=widths.map(([w,v],i)=>lerp(w,v,glyphs[i].progress));
      const width=cells.reduce((s,v)=>s+v,0);
      const size=Math.min(scale,862/Math.max(1,width));
      c.translate(540-width*size/2,1220);c.scale(size,size);
      let x=0;
      for(const [i,{a,b,progress:p}] of glyphs.entries()){
        const next=p>=.5,s=next?b:a;
        const height=a===b?1:Math.abs(1-2*p);
        const w=widths[i][Number(next)];
        if(w&&height>.001){
          c.save();c.translate(x,0);c.scale(cells[i]/w,height);c.fillText(s,0,0);c.restore();
        }
        x+=cells[i];
      }
      if(u>0)line(c,0,88/size,width*u,88/size,5/size,'#a04e34');
    }
    c.restore();
  }
  return Object.freeze({compile,draw});
})();
