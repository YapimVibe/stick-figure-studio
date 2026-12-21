// Canvas hooks for the built-in actions. Use the same authored coordinates
// for the grip and for the wrist. Keep the prop behind the near fingers.
const StickProps = (() => {
  'use strict';
  function brushes(c) {
    const A=StickAct, dark='#252132', white='#fff7e6';
    const rect=(x,y,w,h,color,r=0,sw=0)=>{rrect(c,x,y,w,h,r);fillStroke(c,color,sw,dark)};
    const oval=(x,y,w,h,color,sw=0)=>{ellipse(c,x,y,w,h);fillStroke(c,color,sw,dark)};
    const poly=(points,color,sw=0)=>{path(c,points);fillStroke(c,color,sw,dark)};
    const at=(x,y,s,angle,fn)=>{c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);fn();c.restore()};
    function glove(color) {
      return (ctx,k,[x,y],a,side)=>at(x,y,.001,Math.PI/2-side*a,()=>{
        rect(-80,-26,57,52,color,9,8);
        rect(-74,-20,15,40,white,4);
        oval(0,0,A.glove-4,A.glove-4,color,8);
        oval(-20,29,24,16,color,7);
        oval(11,-28,19,7,'#fff4d76b');
      });
    }
    function fingers(x,y,closed=1) {
      at(x,y,1,0,()=>{
        oval(-8,0,22,23,white,6);
        for(let i=2;i>=0;i--) {
          const u=(1-closed)*(18-4*i);
          rect(-12,-18+12*i,32+u,14,white,7,4);
        }
        at(-4,-12,1,-.52-.55*(1-closed),()=>rect(-16,-6,31,14,white,7,4));
      });
    }
    function pen(q) {
      at(...q.tip,1,q.angle,()=>{
        poly([[0,0],[-10,-32],[10,-32]],'#fdc979',4);
        line(c,0,0,0,-7,5,dark);
        rect(-11,-159,22,129,'#f6b53e',4,5);
        rect(-9,-172,18,18,'#ed7657',4,5);
        rect(-11,-155,22,18,'#62b9c6',2,4);
        line(c,5,-132,5,-47,4,'#fff0b6');
      });
    }
    function mug(q,t) {
      at(...q.socket,1,0,()=>{
        oval(31,0,31,35,null,23);oval(31,0,31,35,null,12);
        c.strokeStyle='#ffb94e';c.lineWidth=11;c.stroke();
        rect(40,-60,142,132,'#ee8c30',23,7);
        rect(51,-41,13,89,'#ffbd53',6);
        oval(111,-57,71,17,'#ffcf78',7);oval(111,-55,59,11,'#603739');
        oval(107,4,24,23,white);oval(117,-3,22,20,'#ee8c30');
        for(let i=0;i<2;i++){
          let x=90+36*i;
          c.beginPath();c.moveTo(x,-88);
          c.bezierCurveTo(x-24,-112,x+28,-122,x+12*Math.sin(t*4+i),-152);
          c.lineWidth=7;c.strokeStyle='#fffbdfbd';c.stroke();
        }
      });
    }
    return {glove,pen,mug,fingers};
  }
  function onStage(c,q,draw) {
    c.save();
    c.translate(0,-.3);c.rotate(-q.lean);c.scale(.001,.001);c.translate(-q.hip[0],-q.hip[1]);
    draw();
    c.restore();
  }
  function gloves(color) {
    return (c,...args)=>brushes(c).glove(color)(c,...args);
  }
  function grip(q,t,drawObject) {
    return (c,k,p)=>{
      if(k==='L')return;
      const brush=brushes(c);
      onStage(c,q,()=>{
        if(drawObject) {
          c.save();c.translate(...q.socket);drawObject(c,t,q);c.restore();
        } else if(q.tip)brush.pen(q);
        else brush.mug(q,t);
      });
      c.save();c.translate(...p);c.rotate(-q.lean);c.scale(.001,.001);
      brush.fingers(0,0,q.tip?1:q.closed);
      c.restore();
    };
  }
  // Called in stage space, after the table, before the writing arm.
  function paperHand(c,q,model) {
    const [a,b,d]=['root','joint','end'].map(key=>{
      const [x,y]=model.world(model.arms.L[key]);
      return [(x-model.x)*1000/(model.flip*model.s)+q.hip[0],(y-model.y)*1000/model.s];
    });
    line(c,...a,...b,28,'#514e5b');line(c,...b,...d,28,'#514e5b');
    brushes(c).fingers(...d,.9);
  }
  function ink(c,q,color='#163f7d') {
    for(const stroke of q.ink) {
      path(c,stroke,false);c.lineWidth=4.8;c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.stroke();
    }
  }
  return Object.freeze({gloves,grip,paperHand,onStage,ink});
})();
