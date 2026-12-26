import { BIG_DISH, FUSION_ENGINE, SLINGSHOT, WARP_DRIVE, type Place } from './place'
import { GARDEN, GATE, LAMPS, SPIRAL, STAIRS } from '../world/kuiper/ruins'

/**
 * The only made-up place in the solar system. The Kuiper Belt around it is real, and so are the facts marked `known`.
 * Somebody was here once. He never meets, sees or hears them, and nothing shows what they looked like.
 */
export const ruins: Place = {
  id: 'ruins',
  name: 'Ruins',
  madeUp: true,
  secret: true,
  hasDoor: true,
  need: 20.9,
  face: 60,
  requires: [SLINGSHOT, FUSION_ENGINE, BIG_DISH],
  sun: 'dark',
  welcome: 'Beep, beep! Here it is! We made up this icy world, and everything on it. But look! Somebody was here, long, long ago!',
  facts: [
    {
      id: 'ruins-spiral',
      title: 'The giant curl',
      lat: SPIRAL.lat,
      lon: SPIRAL.lon,
      level: 'madeUp',
      text: 'Somebody drew this giant curl in the ice! You can only see all of it from up in space. So whoever made it knew how to fly!',
      clue: {
        text: 'Find a giant, glowing curl. It looks like the shell of a snail!',
        sketch: 'M50 50q6 -6 10 2q3 12 -10 15q-19 2 -20 -17q1 -24 23 -25q29 2 29 28q-3 32 -33 33q-37 -2 -38 -37q2 -36 38 -40',
        where: [{ lat: SPIRAL.lat, lon: SPIRAL.lon, size: 18 }],
      },
    },
    {
      id: 'ruins-garden',
      title: 'The frozen garden',
      lat: GARDEN.lat,
      lon: GARDEN.lon,
      level: 'madeUp',
      text: 'It is a garden, frozen like an ice pop! Somebody planted every one of these, and kept them warm under a dome. We don’t know what they are.',
      clue: {
        text: 'Find a round dome that you can see through. Tiny, colorful plants are inside!',
        sketch: 'M8 78A42 46 0 0 1 92 78zM30 78V58M50 78V48M70 78V60M30 58m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M50 48l-7 -10h14zM70 60m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
        where: [{ lat: GARDEN.lat, lon: GARDEN.lon, size: 17 }],
      },
    },
    {
      id: 'ruins-stairs',
      title: 'Two staircases',
      lat: STAIRS.lat,
      lon: STAIRS.lon,
      level: 'madeUp',
      text: 'Giant stairs, right next to tiny ones! So were they big, or were they small? Maybe they were both!',
      clue: {
        text: 'Find two staircases, side by side. One has giant steps, and one has tiny steps!',
        sketch: 'M4 86V68H18V50H32V32H48V86zM54 86V79H60V72H66V65H72V58H78V51H84V44H90V32H96V86z',
        where: [{ lat: STAIRS.lat, lon: STAIRS.lon, size: 17 }],
      },
    },
    {
      id: 'ruins-lamps',
      title: 'The last lamp',
      lat: LAMPS.lat - 9,
      lon: 192,
      level: 'madeUp',
      text: 'Seven lamps stand beside an old road, and one is still on! It has been shining all by itself, for a very long time.',
      clue: {
        text: 'Find a road with a row of lamps beside it. Only one of them is still on!',
        sketch: 'M4 82H96M4 92H96M14 80V50M32 80V50M50 80V50M68 80V50M86 80V50M14 45v-1M32 45v-1M50 45v-1M86 45v-1M61 40a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M68 26V18M54 32L48 26M82 32L88 26',
        where: [
          { lat: LAMPS.lat, lon: 180, size: 15 },
          { lat: LAMPS.lat, lon: 196, size: 16 },
        ],
      },
    },
    {
      id: 'ruins-gate',
      title: 'The giant gate',
      lat: GATE.lat - 12,
      lon: GATE.lon,
      level: 'madeUp',
      text: 'The beeps come from this giant gate! It is made of the same strange metal as your star map. Where could it go?',
    },
    {
      id: 'ruins-belt',
      title: 'The Kuiper Belt',
      lat: 56,
      lon: 60,
      level: 'known',
      text: 'The Kuiper Belt around us is real! It is a giant ring of icy worlds, way out past Neptune. Pluto is one of them!',
      source: 'https://science.nasa.gov/solar-system/kuiper-belt/facts/',
    },
    {
      id: 'ruins-snowman',
      title: 'A real snowman',
      lat: 0,
      lon: 66,
      level: 'known',
      text: 'After Pluto, a real robot flew past this icy world in the Kuiper Belt! It is named Arrokoth, and it looks like a red snowman.',
      source: 'https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/',
    },
  ],
  world: {
    weight: 0.05,
    air: false,
    ground: '#c9e0f0',
    rock: '#6f8fb0',
    layers: ['#e2f2fb', '#b5d3e8', '#86acca', '#54779c'],
    cave: '#141233',
    sky: 'space',
    leftBehind: true,
  },
  land: {
    gravity: 1.3,
    intro: 'It is so quiet here. Let’s land beside the giant gate! Hold the button to slow down!',
    landed: 'You landed! Look, a table, and the cups are still on it! Where did everybody go? Tap the astronaut to jump!',
  },
  puzzle: {
    kind: 'fold',
    intro: 'This is a sheet of space! Fold it, so that the two stars touch. Then the gate wakes up!',
    reward: WARP_DRIVE,
    rewardName: 'Warp drive',
    steps: [
      'You folded space, and the giant gate woke up! Far away places were right next to each other!',
      'Scientists have an idea like this on paper. But nobody knows how to build it.',
      'But somebody here knew how! Now you have a warp drive! Where could it take you one day?',
    ],
    source: 'https://ntrs.nasa.gov/citations/20110015936',
    levels: [
      [
        { size: 4, folds: 1, gold: 2 },
        { size: 5, folds: 2, gold: 2 },
        { size: 6, folds: 2, gold: 2, tricky: 0.25 },
      ],
      [
        { size: 5, folds: 2, gold: 2, holes: 3, bothWays: true },
        { size: 6, folds: 3, gold: 3, holes: 3, bothWays: true },
        { size: 5, folds: 3, gold: 2, holes: 2, bothWays: true },
        { size: 6, folds: 3, gold: 3, holes: 4, bothWays: true },
        { size: 6, folds: 3, gold: 2, holes: 5, bothWays: true },
      ],
      [
        { size: 6, folds: 3, gold: 2, blue: 2, bothWays: true },
        { size: 5, folds: 3, gold: 2, blue: 2, bothWays: true },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 2, bothWays: true },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 4, bothWays: true },
        { size: 5, folds: 3, gold: 2, blue: 2, tricky: 0.25, bothWays: true },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 2, tricky: 0.25, bothWays: true },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 3, tricky: 0.25, bothWays: true },
      ],
    ],
  },
}
