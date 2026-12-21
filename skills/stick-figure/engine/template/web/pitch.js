// A top view of play. Paths use percentages of the field, time uses seconds.
// Ball endpoints bind to player tracks at the specified instant.
const StickPitch=(()=>{
  'use strict';
  function compile({players,ball,guides=[]}){
    const ids=new Set();
    const point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=100);
    function track(keys,valid){
      if(!Array.isArray(keys)||!keys.length||keys.some((k,i)=>!Array.isArray(k)||k.length!==2||
        !Number.isFinite(k[0])||k[0]<0||(i>0&&k[0]<=keys[i-1][0])||!valid(k[1])))
        throw RangeError('Invalid field track');
      return keys.map(([t,p])=>[t,Array.isArray(p)?p.slice():p]);
    }
    if(!Array.isArray(players)||!players.length)throw RangeError('No players');
    const paths=players.map(({id,number,team,path})=>{
      if(![0,1].includes(team)||typeof id!=='string'||!id||ids.has(id))throw RangeError('Invalid player');
      ids.add(id);
      return {id,team,number:number??id,keys:track(path,point)};
    });
    function position(keys,t){
      if(t<=keys[0][0])return keys[0][1].slice();
      for(let i=1;i<keys.length;i++){
        const [a,x]=keys[i-1],[b,y]=keys[i];
        if(t<=b)return x.map((v,j)=>lerp(v,y[j],(t-a)/(b-a)));
      }
      return keys.at(-1)[1].slice();
    }
    const passes=track(ball,p=>point(p)||ids.has(p)).map(([t,p])=>[t,ids.has(p)?position(paths.find(v=>v.id===p).keys,t):p]);
    const marks=guides.map(({id,start,end})=>{
      if(!ids.has(id)||![start,end].every(Number.isFinite)||start<0||start>=end)throw RangeError('Invalid guide');
      return {id,start,end};
    });
    function sample(t){
      if(!Number.isFinite(t))throw RangeError('Invalid field time');
      const cast=paths.map(({id,team,number,keys})=>({id,team,number,at:position(keys,t)}));
      const lines=marks.filter(v=>t>=v.start&&t<v.end).map(g=>cast.find(p=>p.id===g.id).at[0]);
      return {players:cast,ball:position(passes,t),lines};
    }
    function draw(c,t,{x=67,y=465,width=946,height=850,flip=1}={}){
      const state=sample(t);
      if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||Math.abs(flip)!==1)
        throw RangeError('Invalid pitch placement');
      const X=u=>x+width*(flip===1?u:100-u)/100,Y=v=>y+height*v/100;
      const r=Math.min(width,height)*.038;
      c.save();
      try{
        c.fillStyle='#103a37';c.fillRect(x-18,y-18,width+36,height+36);
        for(let i=0;i<10;i++){c.fillStyle=i%2?'#3b865d':'#337953';c.fillRect(x+width*i/10,y,width/10+.5,height)}
        c.strokeStyle='#e1eed2';c.lineWidth=4;c.strokeRect(x,y,width,height);
        line(c,X(50),y,X(50),y+height,4,'#e1eed2');
        circle(c,X(50),Y(50),r*3.1);c.stroke();
        for(const s of [0,1])for(const [w,h] of [[17,51],[6,24]]){
          c.strokeRect(X(100*s),Y(50-h/2),flip*(1-2*s)*width*w/100,height*h/100);
        }
        c.setLineDash([14,11]);
        for(const v of state.lines)line(c,X(v),y,X(v),y+height,6,'#ffe771');
        c.setLineDash([]);
        for(const {at:[a,b],number,team} of state.players){
          circle(c,X(a),Y(b),r);fillStroke(c,team?'#cfe7f7':'#ffdf60',5);
          c.font='bold '+r+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=INK;
          c.fillText(String(number),X(a),Y(b),r*1.6);
        }
        drawMatchBall(c,X(state.ball[0]),Y(state.ball[1]),r*.6,flip*state.ball[0]*.22);
      }finally{c.restore()}
      return state;
    }
    return Object.freeze({sample,draw});
  }
  return Object.freeze({compile});
})();
