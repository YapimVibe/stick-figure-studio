# Stick Figure director rig
Load `director-rig.js` after native `lib.js` and `chars.js` and before your scenes. It does not patch their functions.

```js
drawDirectedStick(ctx, {
  x: 450, y: 1230, s: 540, t,
  role: 'operator',
  cues: [
    {at: 0, pose: 'focus', look: [.5, .25]},
    {at: 1.4, pose: 'surprise', look: [-.15, -.25], blend: .20},
    {at: 2.7, pose: 'relief', blend: .32},
  ],
  hands: {R: {x: 562, y: 1010, bend: -1}},
  strictContact: true,
});
```

Set x/y to the actor's floor anchor. Cues must be sorted in time. Gaze is in face-local coordinates; with `flip:-1` reverse the gaze x if following a world-space object. Hands target world pixels. Contact errors mean a target is out of reach: move the character/prop instead of stretching the arm. When camera and actor are under a common canvas transform, pass the pre-camera coordinates. Feet hold exact resting floor; for level travel use the gait options below. For custom airborne shots pass `grounded:false` and your own explicit leg/lean/bob blocking. Ordinary native drawStick options stay available. `pose` keys: calm, focus, worry, exertion, surprise, excitement, disappointment, relief.

## Level travel

Load the updated template's `lib.js`, `locomotion.js`, `acting.js`, `acting-props.js`, `sequence.js`, `daily.js`, `daily-props.js`, `ring.js`, `stunts.js`, `dynamics.js`, `workshop.js`, `workshop-art.js`, `football.js`, `chars.js` and this folder's `director-rig.js` in that order. The caller still controls the role, cues and props.

```js
const actor = drawDirectedStick(ctx, {
  x: 220, y: 1450, s: 550, t: lt, gait: 'walk', pace: 1,
  role: 'sailor', cues: [{at: 0, pose: 'focus', look: [.85, 0]}]
});
const palm = actor.world(actor.arms.R.end);
```

Use `gait: 'run'` for a running shot, `flip: -1` for leftward travel. Keep x and y fixed at the starting floor anchor. The gait handles travel, lean and both limb pairs. A world-space `hands` target overrides the corresponding arm. The gait rejects unreachable targets even when strictContact is omitted. If a camera follows the actor, translate both terrain and actor by the same amount.

## Fall and leap clips

Use `drawDirectedStick(ctx,{sequence:'trip',t:lt,x:130,y:1350,s:315})` for a 4.4 second run, trip and recovery to one knee. Use `sequence:'jump'` for a 2.2 second leap and landing. The sequence supplies the expression and all joint positions. The templates and stage coordinates are documented in `skills/stick-figure/SKILL.md`. Draw the obstacle from `StickSequence.pose(options).obstacle` using the same camera as the actor.

### Everyday actions with props

Pass the director as the actor renderer so each role keeps its own costume. The helper draws both people and the bench in the same shot.

```js
drawDailyStick(ctx, {sequence:'assist', role:'sailor', t:lt, x:405, y:1350, s:645},
  {drawActor:drawDirectedStick, companion:{role:'courier',cols:['#208f97','#b7e7dd']}});
```

The ten actions and their frame counts are listed in `skills/stick-figure/SKILL.md`. For a custom object use `drawDirectedStick` directly and align the artwork with `StickSequence.pose(o).props` using the model's `stage` function.

### Paired boxing

`StickRing.draw(ctx,{x:325,y:1320,s:570,t:lt},{drawActor:drawDirectedStick})` stages both partners, their footwork and the final glove tap. Supply optional `red` and `blue` appearance objects beside `drawActor`. The timeline and contact test are in the local stick-figure skill.

### Kicks and terrain

`StickStunts.draw(ctx,{sequence:'kick',t:lt,x:350,y:1270,s:430},{drawActor:drawDirectedStick,companion:{role:'sailor'}})` draws both actors and the pad. Other actions use `knockback`, `crawl`, `stairs` or `turn`. The local stick-figure skill documents the floor anchors, source timings, camera and stair geometry.

### Interaction and moving objects

`drawWorkshop(ctx,{sequence:'pull',t:lt,x:415,y:1360,s:715},{drawActor:drawDirectedStick,companion:{role:'courier'}})` draws both characters with a shared grip. Use the same wrapper for `push`, `climb`, `roll`, `explain`, `car`, `lamp`, `table`, `plane` and `prop`. See the local stick-figure skill for the time ranges, camera and physics settings.

### Rigid body shots

`drawContact(ctx,{sequence:'pendulum',x:220,y:1350,s:430,t:lt,physics:{swing:0.71}},{drawActor:drawDirectedStick})` draws a character, a suspended weight and six crates. Use the current template with its vendor folder. Other actions include `domino`, `porcelain` and `lever`. The local stick-figure skill covers their ranges and the reusable `StickWorld.bake` API.

### Pier sequences and transitions

Use `drawDirectedStick(ctx,{sequence:'accelerate',x:150,y:1320,s:680,t:lt,physics:{walkSteps:3}})` for a walk-to-run handoff. Use `drawHarbor(ctx,{sequence:'rush',x:116,y:1320,s:455,t:lt},{drawActor:drawDirectedStick})` for running and falling after an impact. The same helper stages `gate`, `chair`, `board`, `drop`, `sail` and `crowd` using the current template. See the stick-figure skill for geometry, time, controls and simulation limits.

### Stage combat and dialogue

`StickStage.draw(ctx,{sequence:'duel',x:190,y:1320,s:675,t:lt},{drawActor:drawDirectedStick})` draws both performers. Other takes include `stab`, `death`, `clash`, `wall`, `tumble`, `lantern`, `storm` and `exchange`. The current stick-figure template includes automatic framing via `StickCamera.follow`. The local skill lists contact times, dialogue controls and placement examples.

## Rigid props and close-ups

```js
const card = StickDirection.propPose({x:540,y:1000,angle:.12*Math.sin(lt),scale:1});
drawDirectedStick(ctx,{x:540,y:1230,s:535,t:lt,strictContact:true,
  hands:{L:card.grip(-68,8,-1),R:card.grip(68,8,1)}});
card.draw(ctx,c=>{c.fillStyle='#eedab0';c.fillRect(-68,-41,136,82)});
```

Both grips rotate and mirror with the drawing. Use `onContact({time,hand,reachable,errorPx})` to inspect native standing hand targets before camera zoom. Strict mode catches targets inside the minimum radius as well as beyond maximum reach. Keep `armLen` constant for a given character. Use `faceOverlay(ctx,hx,hy,hr)` for glasses or facial accessories that follow head tilt, and `armInFront:true` for the right hand passing in front of the face. A cue with `blend:0` takes effect immediately. Overlapping cues continue from the expression visible when the next one starts.

## Costumes and rich expressions

Load `expressions.js` and `wardrobe.js` before `chars.js`. One appearance object then works in `drawDirectedStick` and in `StickScene` `actor.style`:

```js
drawDirectedStick(ctx,{x:540,y:1500,s:900,t,character:'teyze',
  faces:[{at:0,pose:'blank'},{at:1,pose:'shock',blend:.2},{at:2,pose:'laugh'}]});
```

Override any part with `hair`, `beard`, `glasses`, `nose`, `hat`, `outfit`, `build` or `skin`. Each part takes a name or `{type,color}`. `StickWardrobe` and `StickExpressions.names` list every option. See `docs/gece/karakter.md`.
