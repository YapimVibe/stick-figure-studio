// File preview only. The exporter controls renderFrame itself.
if (!location.search.includes('render=1')) {
  Object.assign(document.body.style,{display:'grid',placeItems:'center',height:'100vh'});
  Object.assign(document.querySelector('canvas').style,{maxWidth:'100vw',maxHeight:'100vh'});
  const start = performance.now();
  function play(now) {
    renderFrame(Math.max(0,Math.floor((now-start)*FPS/1000)) % TOTAL_FRAMES);
    requestAnimationFrame(play);
  }
  requestAnimationFrame(play);
}
