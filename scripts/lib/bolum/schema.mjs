import {loadCatalog} from './engine-catalog.mjs';

const enumOf = names => ({type: 'string', enum: [...names]});

export function buildBeatSheetSchema(catalog = loadCatalog()) {
  const face = {
    type: 'object',
    additionalProperties: true,
    properties: {
      seed: {type: 'number'},
      preset: enumOf(catalog.faceParts.presets),
      eyes: {oneOf: [enumOf(catalog.faceParts.eyes), {type: 'array', items: enumOf(catalog.faceParts.eyes)}]},
      brows: {oneOf: [enumOf(catalog.faceParts.brows), {type: 'array', items: enumOf(catalog.faceParts.brows)}]},
      nose: enumOf(catalog.faceParts.noses),
      mouth: enumOf(catalog.faceParts.mouths),
      head: enumOf(catalog.faceParts.heads),
      ears: enumOf(catalog.faceParts.ears),
      marks: {oneOf: [enumOf(catalog.faceParts.marks), {type: 'array', items: enumOf(catalog.faceParts.marks)}]},
      iris: {oneOf: [enumOf(catalog.faceParts.irises), {type: 'string', pattern: '^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$'}]},
    },
  };
  const viewCue = {
    type: 'object',
    additionalProperties: true,
    properties: {
      at: {oneOf: [{type: 'number'}, {type: 'string'}]},
      during: {type: 'string'},
      view: enumOf(catalog.views),
      turn: {type: 'number', minimum: 0},
      delay: {type: 'number'},
      heading: {enum: [1, -1]},
    },
  };
  const style = {
    type: 'object',
    additionalProperties: true,
    properties: {
      character: enumOf(catalog.characters),
      mood: enumOf(catalog.moods),
      expression: enumOf(catalog.expressions),
      face,
      view: enumOf(catalog.views),
      views: {type: 'array', items: viewCue},
      hat: {oneOf: [enumOf(catalog.hats), {type: 'boolean'}, {type: 'object'}]},
      hair: {oneOf: [enumOf(catalog.hairs), {type: 'object'}]},
      glasses: {oneOf: [enumOf(catalog.glasses), {type: 'object'}]},
      outfit: {oneOf: [enumOf(catalog.outfits), {type: 'object'}]},
      build: {oneOf: [enumOf(catalog.builds), {type: 'array', items: enumOf(catalog.builds)}]},
      carry: {oneOf: [enumOf(catalog.carryItems), {type: 'object'}, {type: 'boolean'}]},
      held: {oneOf: [enumOf(catalog.heldItems), {type: 'object'}]},
    },
  };
  const action = {
    type: 'object',
    additionalProperties: true,
    properties: {
      action: enumOf([...catalog.actions, ...catalog.interactions, ...catalog.interactionAliases]),
      motion: {type: 'string'},
      actor: {type: 'integer', minimum: 0},
      to: {oneOf: [{type: 'integer', minimum: 0}, {type: 'number'}, {type: 'string'}]},
      prop: {type: 'string'},
      table: {type: 'string'},
      expression: enumOf(catalog.expressions),
      view: enumOf(catalog.views),
      duration: {type: 'number', exclusiveMinimum: 0},
      text: {type: 'string'},
    },
  };
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: 'https://stick-figure-studio.local/bolum/beat-sheet.schema.json',
    title: 'Stick Figure Studio bölüm beat sheet',
    type: 'object',
    required: ['cast', 'beats'],
    additionalProperties: true,
    properties: {
      id: {type: 'string'},
      title: {type: 'string'},
      source: {type: 'string'},
      location: enumOf(catalog.locations),
      lighting: enumOf(catalog.lighting),
      resolution: enumOf(catalog.resolutions),
      locationCues: {
        type: 'array',
        items: {
          type: 'object',
          required: ['at', 'location'],
          properties: {at: {type: 'number'}, location: enumOf(catalog.locations)},
        },
      },
      lightingCues: {
        type: 'array',
        items: {
          type: 'object',
          required: ['at'],
          properties: {at: {type: 'number'}, preset: enumOf(catalog.lighting), lighting: enumOf(catalog.lighting)},
        },
      },
      fxCues: {
        type: 'array',
        items: {
          type: 'object',
          required: ['at', 'type'],
          properties: {
            at: {type: 'number'},
            type: enumOf(catalog.fx),
            actor: {type: 'integer'},
            duration: {type: 'number'},
            strength: {type: 'number'}, x: {type: 'number'}, y: {type: 'number'}, scale: {type: 'number'}, seed: {type: 'number'},
          },
        },
      },
      sound: {
        type: 'object',
        additionalProperties: true,
        properties: {
          music: enumOf(catalog.music),
          mute: {type: 'array', items: enumOf(catalog.sfx)},
          cues: {
            type: 'array',
            items: {
              type: 'object',
              required: ['sfx'],
              properties: {t: {type: 'number'}, sfx: enumOf(catalog.sfx), gain: {type: 'number'}},
            },
          },
          remove: {type: 'array', items: {type: 'object', properties: {sfx: enumOf(catalog.sfx)}}},
        },
      },
      tables: {type: 'object', additionalProperties: {type: 'number'}},
      cast: {
        oneOf: [
          {type: 'array', minItems: 1, items: {type: 'object', additionalProperties: true, properties: {x: {type: 'number'}, flip: {enum: [1, -1]}, facing: {enum: [1, -1]}, style}}},
          {type: 'object', additionalProperties: {type: 'object'}},
        ],
      },
      props: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: true,
          properties: {
            id: {type: 'string', pattern: '^[^.]+$'},
            item: {type: 'string'},
            comicItem: enumOf(catalog.comicItems),
            table: {type: 'string'},
            actor: {type: 'integer'},
            weight: {type: 'number', minimum: 0, maximum: 1},
          },
        },
      },
      beats: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          additionalProperties: true,
          required: ['duration'],
          properties: {
            id: {type: 'string'},
            duration: {type: 'number', exclusiveMinimum: 0},
            caption: {type: 'string'},
            speaker: {type: 'string'},
            wordTimings: {type: 'array', items: {oneOf: [{type: 'string'}, {type: 'object', required: ['text'], properties: {text: {type: 'string'}, start: {type: 'number', minimum: 0}, end: {type: 'number', minimum: 0}}}]}},
            punchline: {type: 'boolean'},
            expression: enumOf(catalog.expressions),
            location: enumOf(catalog.locations),
            lighting: enumOf(catalog.lighting),
            camera: {
              oneOf: [
                enumOf(catalog.shots),
                {
                  type: 'object',
                  properties: {
                    type: enumOf(catalog.shots),
                    actor: {type: 'integer'},
                    actors: {type: 'array', items: {type: 'integer'}},
                    prop: {type: 'string'},
                    focusProp: {type: 'string'},
                    focus: {oneOf: [{type: 'string'}, {type: 'object', properties: {x: {type: 'number'}, y: {type: 'number'}}}]},
                    transition: enumOf(catalog.transitions),
                    move: enumOf(catalog.cameraMoves),
                    duration: {type: 'number'},
                    angle: {type: 'number'},
                  },
                },
              ],
            },
            actions: {type: 'array', items: action},
          },
        },
      },
    },
    $defs: {
      gagMotion: enumOf(catalog.gagMotions),
      interaction: enumOf([...catalog.interactions, ...catalog.interactionAliases]),
    },
  };
}
