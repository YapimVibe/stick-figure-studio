// Compile once. Parallel commands read the same snapshot. A shorter command
// holds its final state until the last participant has finished.
const StickScenePlan=(()=>{
  'use strict';
  const lengths={wait:1,wave:1.5,nod:1,shake:1.1,explain:1.8,shrug:1.35,
    take:1.5,place:1.45,inspect:1.85,give:2};
  const events={take:{contact:.31,lift:.4},place:{land:.6,release:.69},
    inspect:{read:.43},give:{offer:.34,contact:.4,release:.62}};
  const tasks=['cards','dial','phone','circle','gavel','stamp'];
  const widths={letter:157,parcel:143,vial:123};
  function check(ok,msg){if(!ok)throw RangeError('StickScene: '+msg)}
  const valid=id=>typeof id==='string'&&id.trim()!==''&&!id.includes('.');
  function compile({actors,tables={},props=[],actions,at,duration,follow=false}){
    check(Array.isArray(actors)&&actors.length&&Array.isArray(actions)&&actions.length,'empty cast or timeline');
    check(typeof follow==='boolean','expected boolean follow');
    const cast=actors.map(({x,flip=1,style={}})=>{
      check(Number.isFinite(x)&&[1,-1].includes(flip),'invalid actor');
      return {x,flip,style:{...style}};
    });
    const counters=new Map(Object.entries(tables));
    for(const [key,x] of counters)check(valid(key)&&Number.isFinite(x),'invalid table');
    const ids=new Set(),stations=[],beats=[],cues={};
    const isActor=i=>Number.isInteger(i)&&i>=0&&i<cast.length;
    const held=i=>items.find(p=>p.actor===i);
    const on=k=>items.find(p=>p.table===k);
    const items=[];
    for(const {id,item,actor,table,weight=item==='parcel' ? .9 : .25,half=widths[item]/2} of props){
      check(valid(id)&&!items.some(p=>p.id===id)&&Object.hasOwn(widths,item),'invalid prop '+id);
      check(Number.isFinite(weight)&&weight>=0&&weight<=1,'weight outside 0..1');
      // Distance from the centre to each hand. Small drawings need a closer grip.
      check(Number.isFinite(half)&&half>0&&half<=120,'half outside 0..120');
      check(actor==null?counters.has(table)&&!on(table):isActor(actor)&&!held(actor)&&table==null,
        'expected one free actor or table for '+id);
      items.push({id,item,weight,half,actor:actor??null,table:table??null});
    }
    let start=0,serial=0;
    for(const entry of actions){
      const group=entry.parallel??[entry],busy=new Set(),used=new Set(),writes=[];
      check(Array.isArray(group)&&group.length,'empty parallel block');
      check(entry.parallel==null||entry.action==null,'action and parallel cannot share a block');
      function reserve(i){
        check(isActor(i)&&!busy.has(i),'invalid or busy actor '+i);
        busy.add(i);
      }
      const commands=group.map(q=>{
        const {action,actor=0,to,meet,table,expression}=q;
        const id=q.id??'a'+(serial+1);serial++;
        check(valid(id)&&!ids.has(id),'invalid or repeated cue id '+id);
        ids.add(id);reserve(actor);
        const a=cast[actor],other=cast[to];
        const {delay=0,watch}=q;
        check(Number.isFinite(delay)&&delay>=0,'invalid delay');
        check(watch==null||(isActor(watch)&&watch!==actor)||items.some(p=>p.id===watch),'invalid gaze target');
        const cmd={id,actor,action,expression,delay,watch};
        check(expression==null||StickAct.hasExpression(expression),'unknown expression');
        let seconds=lengths[action],markers=events[action]??{};
        const prop=action==='take'?items.find(p=>p.id===q.prop):held(actor);
        if(action==='walk'){
          check((to!=null)!==(meet!=null),'walk requires either to or meet');
          let x=to;
          if(meet!=null){
            check(isActor(meet)&&cast[meet].flip===-a.flip,'expected opposite facing partner');
            x=cast[meet].x-a.flip*700;
          }else if(counters.has(to))x=counters.get(to)-a.flip*320;
          check(Number.isFinite(x)&&x!==a.x&&Number.isFinite(x-a.x),'invalid walk destination');
          const distance=Math.abs(x-a.x);
          cmd.steps=2*Math.ceil(distance/400);
          cmd.x=x;
          seconds=cmd.steps*(.34+.1*Math.min(1,distance/300)+.09*(prop?.weight??0));
          markers={arrive:1};
          writes.push(()=>{a.x=x});
        }else if(['take','place','give','inspect'].includes(action)){
          check(prop&&(q.prop==null||q.prop===prop.id),'missing or unheld prop for '+id);
          cmd.prop=prop.id;
          seconds*=1+.18*prop.weight;
          if(action==='give'){
            reserve(to);
            const gap=(other.x-a.x)*a.flip;
            check(!held(to)&&a.flip===-other.flip&&gap>=640&&gap<=730,'receiver busy or out of reach');
            cmd.to=to;
            writes.push(()=>{prop.actor=to});
          }else if(action!=='inspect'){
            const take=action==='take',key=take?prop.table:table;
            check(counters.has(key)&&!used.has(key)&&(take?!held(actor):!on(key)),'busy hand or table');
            used.add(key);
            cmd.table=key;
            const dx=(counters.get(key)-a.x)*a.flip;
            check(dx>=280&&dx<=350,'table out of reach');
            writes.push(()=>{prop.actor=take?actor:null;prop.table=take?null:key});
          }
        }else if(tasks.includes(action)){
          check(!held(actor),'desk work requires a free hand');
          const physics={action,approach:{steps:0,reaction:'calm'}};
          const task=StickDesk.plan(physics);
          seconds=task.duration;
          markers=Object.fromEntries(Object.entries(task.cues).map(([k,v])=>[k,v/seconds]));
          cmd.desk={physics,native:seconds,x:a.x,flip:a.flip};
          const center=a.x+a.flip*355;
          check(!stations.some(s=>Math.abs(s.center-center)<440)&&
            ![...counters.values()].some(x=>Math.abs(x-center)<405),'overlapping workstations');
          stations.push({center,start:start+delay,cmd});
        }else if(action==='interaction'||action==='interact'||StickInteractions.has(action)){
          const interaction=StickInteractions.resolve(q.motion??q.interaction??q.type??q.name??((action==='interaction'||action==='interact')?null:action));
          check(StickInteractions.has(interaction),'unknown interaction '+(q.motion??q.interaction??q.type??action));
          check(to!=null||StickInteractions.solo(interaction),interaction+' needs a partner in `to`');
          check(!held(actor)&&(to==null||!held(to)),'interaction requires free hands');
          cmd.interaction=interaction;
          if(to!=null){
            check(isActor(to)&&to!==actor&&cast[to].flip===-a.flip,'interaction needs an opposite-facing partner');
            cmd.to=to;
            const gap=(cast[to].x-a.x)*a.flip;
            check(gap>=420&&gap<=1200,'interaction partners are out of reach');
            reserve(to);
          }
          seconds=StickInteractions.duration(interaction);
          markers=StickInteractions.markers(interaction);
          // Profiles read best for contact. An authored view wins.
          for(const who of to==null?[a]:[a,cast[to]])if((q.view??'side')!=='front'&&who.style.view==null)
            who.style.views=[...(who.style.views??[]),{during:id,view:q.view??'side'}];
        }else if(action==='gag'){check(typeof q.motion==='string'&&GagMotions.names.includes(q.motion),'unknown gag motion');
          cmd.motion=q.motion;
          // Travelling gags may leave the actor at a new mark, like a walk.
          if(to!=null){
            check(GagMotions.travels(q.motion),'gag motion cannot travel '+q.motion);
            const x=counters.has(to)?counters.get(to)-a.flip*320:to;
            check(Number.isFinite(x)&&x!==a.x,'invalid gag destination');
            cmd.distance=(x-a.x)*a.flip;cmd.x=x;
            writes.push(()=>{a.x=x});
          }
          seconds=GagMotions.duration(q.motion,cmd.distance);
          markers=GagMotions.markers(q.motion);
          check(!held(actor)||!GagMotions.usesHands(q.motion),'gag requires free hands '+q.motion);
          // Clips that read best in profile turn the actor. An authored view wins.
          const view=q.view??GagMotions.view(q.motion);
          if(view!=='front'&&a.style.view==null)a.style.views=[...(a.style.views??[]),{during:id,view}];
        }else check(Object.hasOwn(lengths,action),'unknown action '+action);
        const d=cmd.duration=q.duration??seconds;
        check(Number.isFinite(d)&&d>0,'invalid duration');
        if(q.text!=null||q.words||q.beats){
          const turns=StickCast.fromLines([{voice:'line',text:q.text}],
            [{s:0,e:d,words:q.words,beats:q.beats,shapes:q.shapes}],{line:0});
          cmd.line=StickCast.compile({turns}).lines[0];
        }
        for(const [key,v] of Object.entries({start:0,...markers,end:1}))cues[id+'.'+key]=start+delay+v*d;
        return cmd;
      });
      for(const q of group)if(q.meet!=null)
        check(!commands.some(c=>c.action==='walk'&&c.actor===q.meet),'moving meeting target');
      const end=start+Math.max(...commands.map(c=>c.delay+c.duration));
      beats.push({start,end,commands,actors:cast.map(a=>({...a})),props:items.map(p=>({...p}))});
      for(const write of writes)write();
      start=end;
    }
    const clock=StickCueClock.bind({duration:start,cues},at,duration);
    return {beats,counters,stations,clock,follow,frames:Math.ceil(clock.duration*30-1e-8)};
  }
  return Object.freeze({compile});
})();
