import { BIG_DISH, FUSION_ENGINE, SLINGSHOT, WARP_DRIVE, type Sight } from './place'
import { GATE } from '../world/kuiper/ruins'

/**
 * The only made-up place in the solar system. The Kuiper Belt around it is real, and so are the facts marked `known`.
 * Somebody was here once, and left one thing: a giant gate. He never meets, sees or hears them, and nothing shows what they looked like.
 * There is no photo mission, because there is nothing else to find.
 */
export const ruins: Sight = {
  id: 'ruins',
  name: 'Ruins',
  madeUp: true,
  secret: true,
  hasDoor: true,
  need: 20.9,
  face: 35,
  requires: [SLINGSHOT, FUSION_ENGINE, BIG_DISH],
  sun: 'dark',
  welcome: 'Beep, beep! Here it is! We made up this icy world, and everything on it. But look at that giant gate! Somebody built it, long, long ago!',
  facts: [
    {
      id: 'ruins-gate',
      title: 'The giant gate',
      lat: GATE.lat - 15,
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
  puzzle: {
    kind: 'fold',
    intro: 'This is a sheet of space! Fold it, so that the two stars touch. Then the gate wakes up!',
    reward: WARP_DRIVE,
    rewardName: 'Warp drive',
    steps: [
      'You folded space, and the giant gate woke up! Far away places were right next to each other!',
      'Scientists have an idea like this on paper. But nobody knows how to build it.',
      'But somebody here knew how! Now you have a warp drive! Where could it take you?',
    ],
    source: 'https://ntrs.nasa.gov/citations/20110015936',
    levels: [
      [
        { size: 5, folds: 2, gold: 2 },
        { size: 6, folds: 2, gold: 3 },
        { size: 6, folds: 3, gold: 4, gentle: true },
      ],
      [
        { size: 5, folds: 2, gold: 2, holes: 3 },
        { size: 6, folds: 3, gold: 3, holes: 3, gentle: true },
        { size: 6, folds: 3, gold: 3, holes: 4 },
        { size: 5, folds: 3, gold: 2, holes: 2 },
        { size: 6, folds: 3, gold: 2, holes: 5 },
      ],
      [
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 2 },
        { size: 5, folds: 3, gold: 2, blue: 2, holes: 1 },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 3 },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 4 },
        { size: 5, folds: 3, gold: 2, blue: 2, holes: 3, tricky: 0.25 },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 2, tricky: 0.25 },
        { size: 6, folds: 3, gold: 2, blue: 2, holes: 3, tricky: 0.25 },
      ],
    ],
  },
  dig: {
    treasure: { name: 'ancient ice', color: '#7ff0ff', glow: '#1577c9', clue: '#a5f3ff' },
    twists: ['gates'],
    icy: true,
    level: { boards: 2, treasures: 5, scans: 11, tricky: 3, spare: 2 },
    world: {
      ground: '#93ccf7',
      rock: '#5d6c93',
      layers: ['#c2e6ff', '#8fbfe8', '#6b93c4', '#4c6796'],
      cave: '#10142e',
      sky: 'space',
    },
    intro: 'Look, there are little gates in the ground! In at one, and out at the other. Let’s use them to dig up some ancient ice!',
    steps: [
      'You found ancient ice! It is so cold out here that the little icy worlds hardly ever change.',
      'They are almost as old as our Sun: more than four and a half billion years! So they can tell us how the planets began.',
    ],
    source: 'https://science.nasa.gov/solar-system/kuiper-belt/arrokoth-2014-mu69/facts',
  },
}
