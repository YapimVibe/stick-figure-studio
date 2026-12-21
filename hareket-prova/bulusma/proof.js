// Three independent rehearsals of the same actions in both camera modes.
(()=>{
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const follow=document.body.dataset.mode==='sahne';
  const clips=['visit','friends','advice'].map(key=>StickSocial.compile(StickSocial.presets[key]));
  let total=0;
  window.SHOT_SPANS=clips.map(clip=>{
    const start=total;total+=clip.frames;return [start/30,total/30];
  });
  window.TOTAL_FRAMES=total;
  window.renderFrame=f=>{
    const i=SHOT_SPANS.findIndex(([,end])=>f<Math.round(30*end));
    return StickMeet.render(ctx,clips[i],f/30-SHOT_SPANS[i][0],{follow,drawActor:drawDirectedStick});
  };
  window.grab=q=>canvas.toDataURL('image/jpeg',q);
})();
