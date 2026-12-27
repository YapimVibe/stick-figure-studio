import assert from 'node:assert/strict';
import fs from 'node:fs';
import {compileEpisode} from './lib/bolum/compiler.mjs';
import {loadCatalog} from './lib/bolum/engine-catalog.mjs';
import {validateEpisode} from './lib/bolum/validate.mjs';
import {buildBeatSheetSchema} from './lib/bolum/schema.mjs';

const catalog = loadCatalog();
assert.ok(catalog.gagMotions.includes('slipFall'));
assert.ok(catalog.interactions.includes('slipperThrow'));
assert.ok(catalog.objects.includes('sarjAleti'));
assert.ok(catalog.creatures.includes('kedi'));
assert.ok(catalog.locations.includes('location.swimming-pool'));
assert.ok(catalog.comicItems.includes('simit'));
for (const item of ['map', 'yangintupu', 'radio', 'headphones', 'sedye', 'ucak', 'tekne', 'kamyon']) {
  assert.ok(catalog.comicItems.includes(item), `catalog missing reusable prop ${item}`);
}

assert.ok(catalog.views.includes('side'));
assert.ok(catalog.faceParts.noses.includes('patates') || catalog.faceParts.noses.includes('potato'));

const episode = compileEpisode({
  id: 'test', cast: [{x: -400, style: {character: 'pijamali', mood: 'endise'}}, {x: 300, flip: -1, style: {character: 'profesor', mood: 'saskin'}}],
  props: [{id: 'cable', item: 'cable', table: 'start'}], tables: {start: -80, finish: -20},
  beats: [
    {duration: 2, caption: 'Bir eşya bavul topluyor.', actions: [{action: 'gag', motion: 'surpriseJump', actor: 0}], punchline: true},
    {duration: 2, caption: 'Sonra elden ele geçiyor.', actions: [{action: 'take', actor: 0, prop: 'cable'}]},
    {duration: 2.5, caption: 'Kablo teslim edildi.', actions: [{action: 'give', actor: 0, to: 1, prop: 'cable'}]},
  ],
});
assert.equal(episode.plan.actions.length, 3);
assert.equal(episode.captions.length, 3);
assert.equal(episode.shots[0].type, 'close');
assert.equal(episode.shots[1].type, 'insert');
assert.ok(episode.captions[0].end <= 2);
assert.equal(episode.captions[0].words.length, 4);
assert.ok(Array.isArray(episode.beatTimeline));
assert.equal(episode.plan.props[0].item, 'letter');
assert.equal(episode.plan.props[0].comicItem, 'charger');
const timed = compileEpisode({cast: [{style: {character: 'genc'}}], beats: [{duration: 3, caption: 'Bir iki üç', wordTimings: [{text: 'Bir', start: .3, end: .7}, {text: 'iki', start: .8, end: 1.3}, {text: 'üç', start: 1.4, end: 2.1}]}]});
assert.deepEqual(timed.captions[0].words.map(word => [word.text, word.start, word.end]), [['Bir', .3, .7], ['iki', .8, 1.3], ['üç', 1.4, 2.1]]);
const showcase = compileEpisode(JSON.parse(fs.readFileSync('hybrid/bolumler/props-showcase.beat.json', 'utf8')));
assert.equal(showcase.plan.props.length, 8);
assert.deepEqual(showcase.plan.props.map(prop => prop.comicItem), ['map', 'yangintupu', 'radio', 'headphones', 'sedye', 'ucak', 'tekne', 'kamyon']);


const rich = compileEpisode({
  id: 'rich',
  title: 'Kısa kütüphane turu',
  location: 'bedroom',
  lighting: 'night',
  resolution: '720p',
  cast: {
    INSAN: {x: -420, style: {character: 'teyze', mood: 'supheli', view: 'front', face: {nose: 'patates', head: 'armut'}, views: [{during: 'git', view: 'side'}]}},
    KABLO: {x: 480, facing: -1, character: 'sarjAleti', mood: 'kizgin', carry: 'bavul'},
  },
  beats: [
    {id: 'a', duration: 2.2, caption: 'Teyze kabloya bakıyor.', location: 'location.living-room', lighting: 'evening',
      camera: {type: 'two-shot', transition: 'whip', move: 'slowPush'},
      actions: [{id: 'git', action: 'walk', actor: 0, to: -380}]},
    {id: 'b', duration: 3.4, caption: 'Kablo kaçıyor.', punchline: true,
      actions: [{action: 'interaction', motion: 'whisper', actor: 0, to: 1}],
      fx: 'impactStar'},
    {id: 'c', duration: 2.4, caption: 'Sonra ikisi de donuyor.',
      actions: [{action: 'gag', motion: 'freeze', actor: 1, expression: 'yanbakis'}]},
  ],
  sound: {music: 'bed-night', mute: ['whooshCut'], cues: [{t: 0.2, sfx: 'ding', gain: 0.5}]},
});
assert.equal(rich.location, 'location.bedroom');
assert.equal(rich.plan.actors[1].style.character, 'sarjAleti');
assert.equal(rich.plan.actors[0].style.face.nose, 'patates');
assert.equal(rich.plan.actions[1].motion, 'whisper');
assert.ok(rich.locationCues.some(cue => cue.location === 'location.living-room'));
assert.ok(rich.lightingCues.some(cue => cue.preset === 'evening'));
assert.ok(rich.fxCues.some(cue => cue.type === 'impactStar'));
assert.equal(rich.sound.music, 'bed-night');
assert.equal(rich.shots[0].transition, 'whip');

const badGag = validateEpisode({
  cast: [{style: {character: 'genc'}}],
  beats: [{duration: 2, actions: [{action: 'gag', motion: 'moonwalk', actor: 0}]}],
});
assert.equal(badGag.ok, false);
assert.match(badGag.errors.join('\n'), /moonwalk/);
assert.match(badGag.errors.join('\n'), /slipFall/);

const badChar = validateEpisode({
  cast: [{style: {character: 'ejderha'}}],
  beats: [{duration: 2, actions: [{action: 'wait', actor: 0}]}],
});
assert.equal(badChar.ok, false);
assert.match(badChar.errors.join('\n'), /sarjAleti|kedi|teyze/);

const schema = buildBeatSheetSchema(catalog);
assert.ok(schema.properties.beats);
assert.ok(schema.$defs.gagMotion.enum.includes('jawDrop'));
assert.ok(schema.properties.location.enum.includes('location.bathroom'));

console.log('Bolum compiler checks passed.');
