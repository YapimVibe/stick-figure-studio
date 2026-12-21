---
name: stick-figure
description: Create and render animated stick figures with expressive acting, walking, object handling, physical contacts and camera moves. Use for stick figure films, action scenes, motion studies or narrated explainers.
---

# /stick-figure

```
┌──────────────────────┐
│   ☀      ☁           │  bright sky, sea, props drawn in code
│      ◯   ◯           │  stick people with big white heads, expressive faces
│     /|\ /|\          │
│     / \ / \  🛢       │
│     eye patch        │  1-2 word captions, lowercase, ~70% down
└──────────────────────┘
```

A worked example comes with it: `engine/template` is a finished 37 s reel, "What if pirate eye patches had nothing to do with missing eyes?"

## Quick start for Dots and other coding agents

Use the entire repository as the workspace. The animation APIs below are local scripts, loaded in dependency order. Read the root AGENTS.md before creating a scene. Open index.html for the offline gallery. The examples use no network connections.

Run these commands from the repository root with Node.js 20+, npm and FFmpeg on PATH. Use a fresh name for each project.

```sh
npm run setup
npm run new -- my-film
# Edit projects/my-film/web/scene.js, then render the silent MP4.
npm run render -- my-film
```

The starter includes the director rig and creates a local copy of the engine. Use SHOTS in scene.js. The preview plays automatically when opened in a browser. The exporter drives renderFrame at 30 fps. No voice model or API key is needed.

## Continuous scenes

Use [StickScene.compile](scenes.md) for one shot spanning several actions. It preserves actor marks, object ownership and desk results. Compile once outside the draw loop. Use parallel for concurrent actors, watch for moving gaze targets and plan.cues for contacts. Inspect plan.sample(t).props before and after a handoff. The linked example runs as a complete scene.js in a new project.

## Channel motion presets

For K01–K20, read [channels.md](channels.md) and use the matching shot preset. Compile once and draw at shot-local time. Reuse the source clock for freezes, the announced cues for contact timing and the supplied voice mapping for cast turns. In K13, K19 and K20, set `to` on the speaking role to direct the gaze and gesture, and `reaction` for that listener. Use `follow:true` on K19 for automatic framing of the exchange. Keep screen captions outside the shot's camera transform.

For K05 and K15, set `lettering:true` for a pen underline or sequential letter changes. Bind `reveal` and `complete` via `at`. For K07 and K10, `readFor` adds reading time before the countdown. Drive the action with `state.source` during a replay. Use K10 with `performance:true` for a separate split-screen reaction shot.

For K06, choose `performance:{exchange:'return'}` for returned coins or `performance:{exchange:'redeem'}` for a ration card and bread handoff. For K12, use `pickup:{item:'cup'}` for water or the default sealed vial for inspection. Bind named pickup events with `at` on the shot.

For K09, K11, K14, K16 and K17, enable `performance:true` for the flinch, hide and escape, border crossing, coin throws or assisted rise. Use `at` to retime named events. Keep the default overlay if the scene already stages its own performers.

## Optional narrated template

Only for a requested voice workflow, install the optional voice tools. They download about 1 GB. Use Bash and Python 3.10–3.13.

```bash
ENGINE="$PWD/skills/stick-figure/engine"
KIT="$PWD/kit"
bash "$KIT/setup.sh" --voice
PY="$KIT/.venv/bin/python"
```

## How it fits together
A reel is one folder:
- `script.json`: the voiceover, one sentence per entry.
- `captions.json`: optional text swaps for captions (`{"twenty five": "25"}`).
- `web/shots.js`: the shot list. Each shot is `SHOTS.push({start, end, tr, draw(ctx, lt, t)})` in seconds of the voiceover; `lt` is time inside the shot, `tr` is the transition out (`'whip'` or `'cut'`).
- `web/lib.js` (easing, keyframes `kf`, shapes, text), `web/chars.js` (the stick rig `drawStick`, hats, faces, arm IK, the eye patch), `web/env.js` (sky, clouds, sea, ships, deck, barrels, cannon, lantern, below deck), `web/main.js` (whip blur, vignette, grain, captions). Add new props to `env.js` or a new `env2.js` (list it in `web/index.html`).
- `audio.py`: music and SFX, all synthesised in code and placed in voiceover seconds.

`make.sh` makes the voice, aligns every word (`audio/words_new.json`), mixes the sound, renders the shots in parallel and writes `<folder>/<folder name>.mp4`.

**Timing:** `audio/words_ref.json` is the voice the shots were timed against. When the voice changes but the words don't, `make.sh` warps the shots onto the new take, so a new recording needs no edits. If the script changes, delete `audio/words_ref.json` (the next take becomes the reference) and re-time `shots.js`.

## Walking and running on level ground

The local template loads `lib.js`, `locomotion.js`, `acting.js`, `acting-props.js`, `sequence.js`, `daily.js`, `daily-props.js`, `ring.js`, `stunts.js`, `dynamics.js`, `workshop.js`, `workshop-art.js`, `vendor/matter.min.js`, `rigid.js`, `contact-lab.js`, `contact-art.js`, `flow.js`, `harbor.js`, `harbor-art.js`, `drama.js`, `drama-art.js`, `cinema.js`, `pickup.js`, `delivery.js`, `social-plan.js`, `social.js`, `social-art.js`, `football.js`, `pitch.js`, `desk.js`, `approach.js`, `desk-art.js`, `conversation.js`, `cast.js`, `channel-art.js`, `water.js`, `cue-clock.js`, `performance.js`, `decision.js`, `lettering.js`, `counter.js`, `channels.js`, then `chars.js`. For new side-view travel shots, use the built-in gait with shot-local time. The pirate demo's older `walkLegs` and `walkArms` only serve the original example.

```js
const actor = drawStick(ctx, {
  gait: 'walk', t: lt, x: 190, y: 1450, s: 560, flip: 1, pace: 1,
  face: {turn: .65, look: [.9, 0], mouth: 'smile'}
});
const wrist = actor.world(actor.arms.R.end);
```

- Choose `gait: 'walk'` or `'run'`. Keep the initial floor anchor `x,y`, scale `s`, direction `flip` (1 or −1) and tempo multiplier `pace` constant throughout the shot. For variable speed, integrate speed into one continuous time parameter. The gait already moves the actor. Avoid adding a second x animation, bob, lean, squash or limb keys. `phase` offsets the starting pose in two-step cycles.
- `StickMotion.pose(options)` provides the same geometry for custom artists. Convert local `root`, `joint` and `end` with `actor.world(point)` before applying the camera. L is far and R is near. Each leg has a `contact` of `heel`, `sole`, `toe` or null. With a different body or shoe contour, recheck ground contact.
- `hands.R` or `hands.L` may supply a reachable world-space wrist target `{x,y}`. This overrides the free arm swing. For props carried along, attach the prop to the wrist. Use separate blocking for starts, stops, staircases, lifting and turns.
- Run `node "$ENGINE/tools/check-locomotion.cjs"` with the kit's NODE_PATH set. Use the same browser path as the renderer. Review a silent fixed-camera sample and the intended framing for each new action.

## Planted actions and expressions

The template exposes `StickAct` and `StickProps`. Use a single shot clock `lt` in seconds. Stage coordinates are in thousandths of character scale, with the floor at zero, positive y downward. For these poses choose `acting` without `gait`. The stance fixes the feet and solves both elbows and knees. A target beyond reach throws an error. Move the shoulder or target and check the pose.

```js
// Pick one of the three examples for a shot.
function ring(ctx,lt) {
  const s=930;
  StickAct.spar(lt).forEach((acting,j)=>drawStick(ctx,{
    x:540+(j-.5)*s*StickAct.gap/1000,y:1390,s,flip:j?-1:1,hat:'none',
    acting, hand:StickProps.gloves(j?'#258ddb':'#f65442')
  }));
}
function writing(ctx,lt) {
  const q=StickAct.write(lt);
  drawStick(ctx,{x:298,y:1940,s:1790,hat:'none',acting:q,hand:StickProps.grip(q,lt),
    beforeNearArm(c,model) {
      StickProps.onStage(c,q,()=>{
        c.fillStyle='#fffbed';
        c.fillRect(38,-410,299,171);
        StickProps.ink(c,q);
        StickProps.paperHand(c,q,model);
      });
    }});
}
function pickup(ctx,lt) {
  const q=StickAct.hold(lt);
  drawStick(ctx,{x:255,y:1800,s:1520,hat:'none',acting:q,hand:StickProps.grip(q,lt)});
}
```

- Sparring lasts 3.6 seconds. Each entry of `StickAct.strikes` gives the 30 fps contact frame, attacker index, relative duration and target height adjustment. Use the shared pair state for both fighters.
- Writing lasts 4 seconds in the example. Pass custom pen-down polylines as the second argument of `StickAct.write(lt,strokes)`. A stroke is an array of [x,y] points. Keep the writing within reach. The sample draws “Ata”. It has no automatic font-to-handwriting conversion.
- Pickup lasts 3.9 seconds. The mug is on the table until 0.95 s and back at 2.80 s. For a different prop, use `StickProps.grip(q,lt,(ctx,t,q)=>{ /* handle at (0,0) */ })`. The callback runs in stage units behind the fingers. Check handle and base dimensions on the actual table.
- Supply `face: StickAct.face(lt,[[0,'calm',0],[.55,'doubt',.16],[1.1,'surprise',.13]],[.5,0],0)` to drawStick or drawDirectedStick. Key fields are start, expression and blend seconds. The last two arguments are local gaze and blink. Names are `calm, focus, angry, doubt, surprise, fear, sad, relief, joy, effort, tired`. Use a clear forehead for eyebrow motion. Avoid the default pirate hat.
- Check `node "$ENGINE/tools/check-acting.cjs"` after motion changes. Review the exact camera and hand layers used by the new scene as well.

## Continuous actions in one shot

For a character tripping while running, falling onto their hands, catching their breath and looking back in fear, select `sequence: 'trip'` (4.4 s). For crouch, leap and landing choose `sequence: 'jump'` (2.2 s). Both are deterministic at any source time, including during parallel segment rendering. Use the current template so `sequence.js` loads before `chars.js`. The same option works with the local `drawDirectedStick` wrapper.

```js
// Use one of these actions per shot. The example fits the whole trajectory.
const o = {sequence:'trip', t:lt, x:130, y:1350, s:315, flip:1, hat:'none', belt:false};
const m = StickSequence.pose(o);
path(ctx,m.obstacle);
fillStroke(ctx,'#887263',0);
drawStick(ctx,o);
```

Keep the starting floor anchor and scale fixed. For a close shot apply the same camera matrix to the background, obstacle and actor. The built-in path and timing include root motion, feet, hands and face. Omit `gait`, `acting` and manual limb poses. `m.obstacle` is the world-space stone outline for the authored foot trajectory. Adapt the trajectory before changing obstacle size or position. `m.world(m.arms.R.end)` gives the near palm centre. `m.palms?.R` flags its floor contact. The trip ends on one knee. The jump starts and ends standing.

At 30 fps the toe catches on frame 36, the knee reaches the ground on 48, the palms take weight on 49 and 50 and the gaze changes around 105. In the jump, launch and landing are frames 14 and 32. To retime, sample the entire action with one source clock. Check the visual result with a static camera before adding effects. Run `node "$ENGINE/tools/check-sequence.cjs"` with the same environment as the renderer.

### Everyday actions and interaction

For a complete shot, call `drawDailyStick` once per frame. It draws the matching props and the second character where applicable. Use shot-local seconds and a fixed floor anchor. Keep the entire action inside the same camera transform.

| sequence | Frames at 30 fps | Action |
| --- | ---: | --- |
| `sit` | 100 | Look back, sit, rest, stand |
| `squat` | 86 | Pick up a key and inspect it |
| `tired` | 81 | Shuffle with lowered head |
| `limp` | 85 | Shorten support on the bandaged leg |
| `panic` | 60 | Run and glance back |
| `carry` | 132 | Lift a crate, take two steps, put it down |
| `cart` | 108 | Push, pause and pull a luggage cart |
| `assist` | 80 | Help a seated partner stand |
| `greet` | 102 | Shake hands, embrace and step back |
| `talk` | 90 | Gesture and open the mouth on beats |

```js
drawDailyStick(ctx, {sequence:'carry', x:265, y:1360, s:765, t:lt});
```

For `talk`, pass `beats:[0.18,0.45,1.12]` in shot-local seconds to time mouth openings. An empty array keeps the mouth closed. Arm gestures follow the clip. For walking clips, frame the whole path or follow the hip with the camera. To mirror the full action, set `flip:-1`.

For custom art use `drawStick` and `StickSequence.pose(o)`. The returned model `m` exposes stage coordinates in `m.props`. Map a point with `m.stage(point)`, e.g. `m.stage(m.props.crate.sockets.R)` while carrying. Compare it to `m.world(m.arms.R.end)`. Seat, key, crate and cart graphics are in `daily-props.js`. For a manual pair, give the second actor the same sequence, time, scale and floor, set `partner:true`, reverse the flip and set its x to `m.stage([m.props.pair.gap,0])[0]`. Run `node "$ENGINE/tools/check-daily.cjs"` to check both directions.

### Boxing footwork and reactions

`StickRing.draw(ctx,{x:325,y:1320,s:570,t:lt})` draws two training partners on the same floor, including gloves. Use a single shot-local clock over 234 frames at 30 fps. The first fighter walks into the guard anchored at x, the other faces them at x + flip × 0.674 × s. Both advance towards screen right after the first exchange. Use `flip:-1` to mirror the entire pair. For a tighter crop after the walk, follow the midpoint of `StickRing.pose(o).x` and `StickRing.pose(o,true).x` with the camera.

The pair plants at frames 24 and 29, blocks at 54 and 73, misses at 109, counters at 142 and 164, then touches gloves at 208. To use only the second exchange, start at source frame 129 with `t:129/30+lt` and play 52 frames. `StickRing.events` provides the source frames and identifies the missed punch and glove tap. Only use impact cues on blocked punches. With the director installed, pass `{drawActor:drawDirectedStick,red:{role:'sailor'},blue:{role:'courier'}}` as the third argument. Override costumes with `cols`, `vest` and `headwear`. Keep the default hand drawing for the authored 47-unit glove radius. Run `node "$ENGINE/tools/check-ring.cjs"` in the renderer environment.

### Kicks, falls and terrain

Use `StickStunts.draw(ctx,o)` once per frame for a full action with its props. Keep the original position fixed and put any camera transform around the whole call. The sequence includes its own travel and expression. Supply local seconds as `t` and mirror with `flip:-1`. The function returns an array of actor models. Pass `{drawActor:drawDirectedStick}` as the third argument to use the director.

| Sequence | Source frames at 30 fps | Staging |
| --- | ---: | --- |
| `kick` | 86 | Both training partners, front kick, pad contact on frames 22–24, recoil and landing. Use `{companion:false}` for a solo drill. |
| `knockback` | 86 | Pad holder alone, thrown backwards. Hip contact at 45 and foot contacts at 56 and 61. |
| `crawl` | 98 | Opposite hand and foot advance together, pause to look up, then move on. `m.palms` flags planted hands. |
| `stairs` | 120 | Six upward steps. Treads span 133 units and rise 59 per step, at a scale of 1000. |
| `turn` | 92 | Run, brake, face the camera briefly, accelerate back. The pivot foot is planted on frames 34–55. |

```js
const o = {sequence:'kick', t:lt, x:350, y:1270, s:430};
StickStunts.draw(ctx, o);
```

For stairs with a custom background, set `terrain:false` in the third argument and use `StickStunts.step(i)` and `StickStunts.level(x)` in stage units. The stairs start with the feet on levels −1 and 0. For the turn, the anchor is near the braking point. The run starts about 1160 units behind it. For a tracking shot, center around `StickSequence.pose(o).x` and keep the ground visible. During the turn, `m.props.depth` stores projected elbow and knee depth in stage units. Check contacts and bone lengths with `node "$ENGINE/tools/check-stunts.cjs"`. Inspect a fixed-camera proof before applying a moving camera.

### Interaction and moving objects

`drawWorkshop(ctx, options)` draws a complete action in a single call and returns `{cast,state}`. Supply one local clock, a fixed stage origin `x,y` on the floor, scale `s` and optional `flip:-1`. The actor is first in `cast`. Vehicles have no actors. Keep the same transformation for the cast and their objects. For camera tracking, `StickWorkshop.sample(sequence,lt,physics)` returns the prop state, including vehicle travel `x` in stage units. One stage unit spans s/1000 pixels.

| Sequence | Frames at 30 fps | Controls and contacts |
| --- | ---: | --- |
| `push` | 81 | One hand against the other character's back, frames 14–50 |
| `pull` | 88 | The partners share one grip, frames 14–50 |
| `climb` | 111 | Move one hand or foot at a time across the wall holds |
| `roll` | 78 | Crouch, tuck, full rotation, stand. Allow roughly 1960 units of travel |
| `explain` | 107 | Supply `beats` as seconds. The hand leads the mouth and the nod follows |
| `car` | 120 | Wheel travel, braking and suspension. `physics.speed` from 560 to 1400, default 1120 |
| `lamp` | 113 | Pull cord, light cone and swing. `physics.damping` from 0.3 to 2.8, default 1.08 |
| `table` | 123 | Release on frame 18. Ball hits tabletop and floor. `physics.restitution` from 0.33 to 0.83, default 0.57 |
| `plane` | 106 | Pitch about the rear wheel, then ascend. `physics.climb` from 80 to 203, default 151 |
| `prop` | 90 | Film prop with a two-hand grip and stylized recoil. `physics.kick` from 0.3 to 1.4, default 1 |

```js
drawWorkshop(ctx,{sequence:'table',x:270,y:1310,t:lt,s:655,physics:{restitution:.65}});
```

For a vehicle, set the camera around its current position. In a 1080-wide shot, use `x:540`, `s:860` and translate the context by `-0.86*state.x` horizontally around the whole scene. Subtract 150 units from the plane's tracked center to leave room for its tail. When a shot only needs an actor, use the sequence with `drawStick` and draw your own matching artwork. Actors and props use the same `physics` object. For other compositions `StickDynamics` exposes the oscillator, ball with optional horizontal tabletop, car, lamp, plane and prop recoil as time-sampled 2D models. Each model has its own contact geometry. Test new shapes separately. Run `node "$ENGINE/tools/check-workshop.cjs"` in the renderer environment.

### Football and aircraft

Use shot-local seconds. Set contact times to match existing beats, or read the defaults from the plan. A single pose drives the figure, gaze, ball, spin and shadow. The four values of `physics.move` are `throw` (two-hand overhead release), `kick`, `header` and `receive` (chest). Use `flip:-1` to mirror the whole play.

```js
const shot = {x:260,y:1350,s:580,duration:1.8,contactTime:.68,netTime:1.24,
  physics:{move:'kick',net:true,to:[1160,-400]}};
const cues = StickFootball.plan(shot);
const m = drawFootball(ctx,{...shot,t:lt});
const ballCenter = m.stage(m.props.ball);
```

`net:true` makes a kick rebound at the target. Draw the actual goal in the set. The plan exposes `contactTime` and optional `netTime`. Add the shot start to get film time. Optional `physics.from` and `to` are ball centers in local units with 1000 per actor scale, positive Y down. Keep them at least one radius above the floor. Test custom trajectories for obstacles. The radius defaults to 64 and supports 45–80. For manual scrubbing, `physics.p` overrides the clock with normalized progress. Keep the overhead throw in its own shot as it uses a longer fixed arm rig. Pass `{drawActor:drawDirectedStick,drawBall(ctx,x,y,r,angle){ /* custom ball */ }}` as the third argument to customize art.

For aircraft, the default is `takeoff` with liftoff at 1.66 s. Use `parked` for still wheels and blades, `start` for a stationary engine run-up, or `landing` for touchdown at 1.10 s and braking to rest by 3.20 s. Pass `{pilot:{hat:'none'}}` as the third argument to `drawWorkshop` to clip a pilot to the canopy. For custom drawings call `StickDynamics.airframe({time:lt,ground:1200,gear:[46,113,35],pitch,scale,travel,clearance,start:0})`. Gear values are the axle coordinates and outside radius before scaling. Ground, rolling distance and vertical clearance are stage lengths. The result gives pivot `y`, propeller angle `prop`, angular speed `rate`, wheel angle `wheel` and contact state `grounded`. Omit `start` for a stopped propeller.

### Rigid bodies and contact shots

Use one local clock in seconds at 30 fps. The current template includes the MIT-licensed Matter.js 0.20.0 browser build and license in `web/vendor`. Copy that folder along with the template. Draw the floor at `y`. The whole take, including the props, accepts `flip:-1` and the same camera transform.

```js
const take = StickLab.take('porcelain', {strength:875});
drawContact(ctx, {sequence:'porcelain', x:280, y:1330, s:550, t:lt, physics:{strength:875}});
const impact = take.impact.t;
```

The optional third argument accepts `{drawActor:drawDirectedStick, debug:true}` when the director rig is loaded. Use debug only for contact review. The return value includes `actor`, `objects` and `events`. Use `take.events` to time release, hit and break effects. Hit events report incoming normal speed in stage units per second from 35 upward.

| Sequence | Frames | Physics option | Default | Range |
| --- | ---: | --- | ---: | --- |
| domino | 115 | spacing in stage units | 114 | 82–206 |
| pendulum | 112 | swing in radians | 0.71 | 0.54–0.74 |
| porcelain | 96 | strength in stage units/s | 875 | 450–1500 |
| lever | 106 | mass in relative units | 5 | 0.5–12 |

For custom shots bake once, then draw the sampled objects using your own art. All positions are centers in thousandths of character scale, positive y down. The solver advances at 180 Hz. It records a short take in memory so cuts, reverse seeks and repeated frames can share the same result.

```js
const world = StickWorld.bake({frames:90, gravity:1800, bodies:[
  {id:'floor',x:0,y:50,w:2200,h:100,fixed:true},
  {id:'crate',x:150,y:-92,w:184,h:184,mass:2},
  {id:'ball',x:-220,y:-300,r:55,release:0.4,vx:640,bounce:0.4}
]});
// Inside the shot
for (const b of world.sample(lt)) { /* draw around b.x, b.y, rotated by b.angle */ }
```

Use `drive(t)` returning `{x,y,angle}` for a hand collider. A body may instead use a delayed `release`, velocity `vx,vy` and angular speed `omega` in radians per second. Optional `joints:[{id,x,y,length}]` connect body centers to fixed world anchors. Length zero is a hinge. A free rectangular body with `breakSpeed` becomes six boxes with `parent,row,col` at threshold. This is a discrete 2D approximation. Check thin shapes and rapid travel for tunneling. The character is posed by the rig, so register any required moving contact surfaces explicitly. Run `engine/tools/check-rigid.cjs` with Playwright available.

### Walk-to-run transitions and pier interactions

Use the current template and shot-local time in seconds. `accelerate` begins walking, blends into running at the requested step and keeps running. For travel with a fall, choose `rush` instead. Use a single renderer per actor.

```js
drawStick(ctx,{sequence:'accelerate',x:180,y:1320,s:650,t:lt,physics:{walkSteps:3}});
```

In a separate shot with a sliding door, step, seat and steering wheel, use the full scene helper.

```js
drawHarbor(ctx,{sequence:'board',x:410,y:1350,s:620,t:lt,physics:{delay:0.2}});
```

The third argument optionally accepts `{drawActor:drawDirectedStick,debug:true}` if the director rig is loaded. Disable joint markers for delivery. Place the ground at `y`. Set `flip:-1` to mirror the entire scene, and apply camera motion outside the call. The returned `cast` and `state` use local stage coordinates, with 1000 units per character scale before this outer transform. `events` contains the simulation events for rush and drop.

| Sequence | Frames at 30 fps | Option in physics | Default | Range |
| --- | ---: | --- | ---: | --- |
| rush | 110 | power | 1 | 0.7–1.3 |
| gate | 89 | angle in radians | 1.4 | 0.85–1.5 |
| chair | 96 | give in stage units | 14 | 2–22 |
| board | 114 | delay in seconds | 0.2 | 0–0.4 |
| drop | 94 | initial downward speed | 500 | 0–850 |
| sail | 102 | wind multiplier | 1 | 0–2 |
| crowd | 114 | integer count | 8 | 3–12 |

- `StickFlow.gait(t,walkSteps)` returns a raw stage pose. `StickFlow.fall(StickFlow.gait,50/30,{power:1})` bakes the next two seconds of a side-view backward fall. Its `sample(t)` uses absolute shot time. The rush shot times the incoming ball to the head at frame 50. The reaction uses an imposed impulse, a constrained trunk and damped limb dynamics with a flat floor. Other obstacles and body self-contact require separate handling.
- `gate`, `chair` and `board` have authored contact geometry. Retarget grips, supports and clearance when replacing artwork. `StickHarbor.take('drop',{speed:500}).events` gives the actual glass impact and break times. Reuse `StickHarbor.materials` with StickWorld for stylized glass, wood and metal responses.
- `StickHarbor.fabric({cols:1,rows:12,dx:1,dy:30,pins:{0:[0,0]},wind:1,load:5})` returns a function of time for a weighted rope. Use multiple columns and pinned corners for cloth. Build once per shot. The particle grid responds to gravity and wind without obstacle or self-collisions.
- `StickHarbor.group(lt,{count:8,seed:911})` returns actors in depth order on three lanes. Feet use distance and followers respect the preceding actor in their lane. For custom rendering, use each returned gait and phase with `t:0` to avoid double travel. This is a lane model with no pathfinding.

Run `engine/tools/check-harbor.cjs` with Playwright available for mirror, support, body, prop and seek checks.

### Walk up to a table, inspect a prop and set it down

Use `StickPickup.draw` for a single continuous take. Load `pickup.js` after `drama-art.js`, as in new projects. The actor walks toward the final stance at (x, y). Its first hip position is x + flip × s × plan.startX / 1000. Frame the full path or track it. The table, grip and gaze share the character clock and mirror together.

```js
const physics = {item:'letter', steps:3, height:430, hold:.7};
const take = StickPickup.plan(physics);
const SHOTS = [{
  start:0, end:take.frames / 30, tr:'cut',
  draw(ctx,lt) {
    ctx.fillStyle='#70a4af';
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ce8a58';
    ctx.fillRect(0,1300,W,H-1300);
    StickPickup.draw(ctx,{x:620,y:1300,s:650,t:lt,physics});
  }
}];
```

Choose `letter`, `vial` or `parcel` to vary the illustration, response and default weight. A fourth pickup option, `cup`, adds a sip of water. Keep the default mouth and rim geometry for lip contact. This option is specific to `StickPickup`. Use the `sipStart`, `swallow` and `sipEnd` cues for the drinking interval. In `physics`, set `steps` from 1 to 5, `weight` from 0.5 to 1.5, grip `height` from 410 to 450 stage units and extra inspection time `hold` from 0 to 4 seconds. Weight controls the authored effort and recoil. `take.cues` gives exact seconds for notice, heel, contact, lift, inspect, lower, land and release.

For custom art pass a third argument with `drawObject(ctx,props)`, `drawTable(ctx,tableY)` or `drawActor:drawDirectedStick`. The object callback starts at the rotated grip with its base 72 units below the grip. The table callback uses stage space, with its top at tableY. The returned pose exposes `props.owner` (table, both, hand), `props.grip`, `props.angle` and `props.socket`. Use `pose.stage(pose.props.socket)` for the canvas point before the camera. The gallery example lives under `hareket-prova/tezgah`.

### Pick up, carry and pass an object to a second character

Use `StickDelivery.draw` for one uninterrupted shot. The sender approaches the table from the left. The receiver waits across the stage, grips the opposite edge and takes the load before the sender lets go. The full scene is mirrored with `flip:-1`. New project templates load `delivery.js` after `pickup.js`.

```js
const physics = {item:'parcel',steps:4,weight:1.45,delay:.2};
const take = StickDelivery.plan(physics);
const SHOTS = [{
  start:0, end:take.frames / 30, tr:'cut',
  draw(ctx,lt) {
    ctx.fillStyle='#96cbc7';
    ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#eeb172';
    ctx.fillRect(0,1180,W,H-1180);
    const s=1000000/(take.receiverX-take.startX+480);
    const x=540-(take.receiverX+take.startX)*s/2000;
    StickDelivery.draw(ctx,{x,y:1180,s,t:lt,physics},
      {drawActor:drawDirectedStick,receiver:{hat:'sailor',role:'sailor'}});
  }
}];
```

`steps` is the number of carrying steps after pickup (2–8), independent of the initial approach. `delay` is extra time before the receiver takes hold (0–1 second, rounded to a frame). Items, height and weight follow the pickup API. The origin is the sender's first stop by the table, and `receiverX` is in local stage units. Leave room behind the table for both actors.

For the default letter, the timeline lasts 240 frames at 30 fps. The events in `take.cues` are in seconds. Use `touch`, `lift`, `depart`, `arrive`, `offer`, `contact`, `loaded`, `release` and `inspect` for edits or sound cues. `StickDelivery.sample(t,physics)` returns the two local poses and shared prop. The sender owns the left socket. The receiver uses the far socket, mirrored about its own origin. A custom `drawObject(ctx,props)` uses local grip points at (0, 0) and (take.span, 0) with the base at y=72. For camera framing and live controls see `hareket-prova/teslim/stage.js`.

### Two-person meetings, speech gestures and timed contact

Use `StickSocial.compile` once per list, then call `StickMeet.render` for the complete set or `StickMeet.draw` to place the actors inside your own environment. Four example lists are in `StickSocial.presets` under `visit`, `friends`, `advice` and `welcome`.

```js
const meeting = StickSocial.compile([
  'enter', 'shake',
  {action:'ask', actor:0, beats:[[.32,.14,31],[.69,.18,44],[1.13,.16,24]]},
  {action:'explain', actor:1, speed:.8},
  'agree', {action:'pat', actor:1}, 'wave'
]);
const SHOTS = [{
  start:0, end:meeting.duration, tr:'cut',
  draw(ctx,lt) {
    StickMeet.render(ctx,meeting,lt,{drawActor:drawDirectedStick});
  }
}];
```

| Actions | Timing and placement |
| --- | --- |
| `enter` | Actor 0 knocks twice, pulls the sliding door, walks through and stops. The door closes automatically. Use this once at the beginning or omit it for a meeting already in progress. |
| `wave`, `beckon`, `bow` | Choose actor 0 or 1 for the greeting. The other actor responds. |
| `shake`, `bump`, `five` | Shared hand contact for a handshake, fist bump or high five. |
| `hug`, `pat` | Both actors step in, touch and step back. Actor selects the upper arm in the hug or the giver of the shoulder pats. |
| `explain`, `ask`, `point`, `shrug`, `laugh` | Actor selects the speaker. Optional `beats` are triples of peak time, half-width in local seconds and mouth opening from 0 to 55. Use the actual clip duration after speed changes. Sample beats have no audio. |
| `agree`, `refuse`, `wait` | Nod, shake the head or hold both people at rest. |

The default actor is 0. Set speed between 0.65 and 1.5 per action. The compiled timeline exposes `frames`, `duration`, `clips` and `events`. Clip starts and counts are in frames. Event times are in seconds. Use the compiled clock once, including for out-of-order rendering. `StickSocial.sample(meeting,t)` returns the local poses, current clip and door state. `StickMeet.draw(ctx,meeting,t,{x,y,s,flip,actors,drawActor,drawDoor})` draws only the cast and optional door, with floor at y. The second actor faces inward at local x=570. Reserve space to the left of x for the entrance. Keep the original script dependency order in the template.

### Stage combat, acting and automatic framing

Use `StickStage.draw` for a complete take in the current template. Pair scenes draw both actors. Coordinates are in thousandths of scale, y points down, and t is shot-local seconds. Draw the ground at y, except when the take supplies its own stairs or water.

```js
StickStage.draw(ctx,{sequence:'stab',x:178,y:1310,s:495,t:lt,physics:{reaction:1}});
```

The optional third argument accepts `{drawActor:drawDirectedStick,companion:{cols:['#147970','#74d4c2']},debug:true}` with the director rig loaded. Supply appearance options for the companion. Disable debug before delivery. The returned cast uses local stage coordinates before placement and camera transforms. Use `flip:-1` to reflect the whole shot. For a held prop, a closed hand and its prop share the same wrist transform. `StickStage.hand(ctx,grip,angle)` draws at the current origin in stage units. Grip goes from zero to one and angle is in radians.

| Sequence | Frames at 30 fps | Option under physics | Default | Range |
| --- | ---: | --- | ---: | --- |
| stab | 121 | reaction amplitude | 1 | 0.7–1.2 |
| death | 98 | delay in seconds | 0.15 | 0–0.5 |
| duel | 101 | reach of the sword and staff | 358 | 310–402 |
| clash | 90 | force multiplier | 1 | 0.5–1.2 |
| wall | 86 | recoil multiplier | 1 | 0.5–1.3 |
| tumble | 101 | rise per stair | 90 | 60–120 |
| lantern | 104 | weight multiplier | 1 | 0.5–1.5 |
| storm | 97 | horizontal wind | 0.4 | −1 to 1 |
| exchange | 123 | reply delay in seconds | 0.25 | 0–0.55 |

- `stab` uses prop occlusion and a staged collapse. `death` plays the collapse alone. The final pose holds still with crossed eyes. Set `face:{expired:false}` on the affected actor to retain closed eyelids. `StickDrama.events(sequence,physics)` returns shot-local events including contacts, landing and stillness where applicable.
- Sword and staff have three timed parries. `clash` has three palm contacts. These actions use authored choreography with fixed partner spacing. Use `StickStage.cross(a,b)` on the two cast members at a parry. It returns the intersection of the weapon axes.
- `tumble` adapts the tucked roll to six stair treads. It uses a sampled silhouette, gravity and a clearance constraint. Use `StickDrama.terrain(x,rise)` for the local step elevation. The fall path is specialized to those stairs.
- `StickStage.fire(ctx,lt,{wind:.4})`, `StickStage.rain(ctx,lt,{wind:.4})` and `StickStage.water(ctx,lt,{wind:.4,splashes:[[.9,-210]]})` draw seeded visual effects around the current origin. A splash pair contains time in seconds and local x. Place the flame origin at the base of the fire. Smoke is included.
- `exchange` accepts top-level `beats:[[0,.25,.15,34],[1,1.1,.16,41]]`. Each tuple contains speaker index, peak time, half duration and mouth opening from 0 to 55. With provided beats, the speaker's hands anticipate each cue and the listener's eyes follow. Supply cue times from the actual dialogue for production. The demonstration is silent and uses example beats.

For automatic tracking, draw actors and scenery in one transform. The example assumes a portrait canvas and an unmirrored local stage. `StickCamera.follow` returns local center coordinates and zoom. For other scenes bake once with `StickCamera.bake({frames,targets:t=>[[x,y,radius]],width,height})` and sample the returned function at shot-local seconds. Provide the points of interest at each time, including props. Repeated or reversed frame requests produce the same camera.

```js
const shot={sequence:'tumble',physics:{rise:90},t:lt};
const {cx,cy,z}=StickCamera.follow(shot,1080,1920);
ctx.save();
ctx.translate(540-cx*z,960-cy*z);
ctx.scale(z,z);
StickStage.draw(ctx,{...shot,x:0,y:0,s:1000});
ctx.restore();
```

Run `engine/tools/check-drama.cjs` with Playwright for pose, floor, prop, camera, dialogue and mirror checks.

## Steps for a narrated explainer
1. **Script.** About 110 to 120 words for 38 to 40 seconds, one idea per sentence: a "what if" hook, the common belief, a turn on "But", examples that build, one shot that shows the mechanism, and a payoff that answers the hook. Show it to the user before animating.
2. **Facts.** Check every claim with sources. Hedge theories ("scientists think").
3. **Folder.** `cp -r "$ENGINE/template" <reel>`, then empty its `audio/` and replace `script.json` (and `captions.json`).
4. **Voice.** In the folder: `"$PY" "$ENGINE/tools/tts_kokoro.py"` (free) or the user's own recording, or ElevenLabs with `ELEVENLABS_API_KEY` (`"$PY" "$ENGINE/tools/tts_elevenlabs.py" audio/vo_el.mp3`). Put the take at `audio/vo.wav`, then `"$PY" "$ENGINE/tools/align.py" audio/vo.wav` and read the word times in `audio/words_new.json`.
5. **Shots.** Rewrite `web/shots.js`: about 10 to 12 setups, most 2 to 4 s, the explainer shot longer. A new idea gets a new setup. Start the hook in action on frame 1. Keep faces and key props out of the caption band (y about 1250 to 1420) and inside Instagram's safe area (x 100 to 980, y 220 to 1500).
6. **Stills.** From the folder: `node "$ENGINE/tools/render.js" stills 1.5,4.2,9.0` writes `stills/`. Look at the busiest moments and fix them before a full render.
7. **Sound.** Edit the cues in `audio.py` against the word times.
8. **Build.** `bash "$ENGINE/make.sh" <reel>` (keeps `audio/vo.wav`; pass `kokoro`, `elevenlabs` or a file to replace it). `WORKERS=8` on a machine with more cores. `AUDIO_ONLY=1` remixes the sound without re-rendering.
9. **Hand over** `<reel>/<name>.mp4`.

## Style
- Captions: Poppins Bold, white with a dark outline, 1 to 2 words, lowercase, no punctuation (`capText()` in `main.js` does it; digits and `%` stay). No em dashes anywhere on screen.
- Bright saturated palette, ink outlines (`#221c22`), soft contact shadows, slow push-ins with handheld drift, whip transitions with motion blur. An impact is a burst, a shake and a flash.
- SFX sit under the voice (gain about 0.38). The music is a quiet plucked underscore, ducked under the voice, never a loud loop at the start.
