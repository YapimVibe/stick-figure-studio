// The editor and CLI share the action schema and frame timings.
const StickSocialPlan=(()=>{
  'use strict';
  const GAP=570;
  const lengths=Object.freeze({
    enter:154,wave:56,beckon:55,shake:69,bump:47,five:48,hug:106,pat:98,
    explain:68,ask:54,point:55,shrug:52,agree:39,refuse:41,laugh:56,bow:54,wait:30
  });
  const markers={
    enter:{knock:13,knockAgain:21,grasp:37,slide:42,letGo:55,open:66,pass:92,close:152},
    shake:{touch:19,pump:28,pumpAgain:40,release:49},bump:{touch:21,release:24},
    five:{touch:20,release:23},hug:{embrace:36,separate:68},pat:{touch:38,again:55},
    wave:{raised:17},beckon:{curl:20},explain:{emphasis:25},ask:{question:31},
    point:{indicate:21},shrug:{peak:22},agree:{nod:16},refuse:{turn:16},laugh:{peak:21},bow:{low:24}
  };
  const presets=Object.freeze({
    visit:['enter','shake',{action:'explain',actor:1},'agree','hug',{action:'wave',actor:1}],
    friends:['wave',{action:'beckon',actor:1},'bump','five',{action:'laugh',actor:1},'hug'],
    advice:['ask',{action:'shrug',actor:1},'refuse',{action:'point',actor:1},'agree',{action:'pat',actor:1},'bow'],
    welcome:['enter',{action:'wave',actor:1},'bow','shake','ask',{action:'explain',actor:1},'agree','pat','five','laugh']
  });
  const speech=['explain','ask','point','shrug','laugh'];
  function compile(list=presets.visit){
    if(!Array.isArray(list)||!list.length)throw RangeError('Provide a non-empty action list');
    const clips=[],events=[];
    let frames=0;
    for(const [index,entry] of list.entries()){
      const {action,actor=0,speed=1,beats}=typeof entry==='string'?{action:entry}:(entry??{});
      if(typeof action!=='string'||!Object.hasOwn(lengths,action)||![0,1].includes(actor)||
        !Number.isFinite(speed)||speed<.65||speed>1.5)throw RangeError('Invalid action at '+index);
      if(action==='enter'&&(index||actor))throw RangeError('The visitor enters first, as actor 0');
      const count=Math.round(lengths[action]/speed);
      if(beats!==undefined&&(!speech.includes(action)||!Array.isArray(beats)||beats.some(q=>
        !Array.isArray(q)||q.length!==3||!q.every(Number.isFinite)||q[0]<q[1]||
        q[0]+q[1]>count/30||q[1]<=0||q[2]<0||q[2]>55)))throw RangeError('Invalid local speech beats');
      const clip={action,actor,index,start:frames,count,beats:beats?.map(q=>q.slice())};
      clips.push(clip);
      for(const [kind,f] of Object.entries(markers[action]??{})){
        events.push({index,kind,actor,t:(frames+count*f/lengths[action])/30});
      }
      frames+=count;
    }
    return {clips,events,frames,duration:frames/30,door:clips[0].action==='enter'};
  }
  return Object.freeze({GAP,lengths,presets,compile,speech});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=StickSocialPlan;
