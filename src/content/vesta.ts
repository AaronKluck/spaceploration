import type { Place } from './place'

export const vesta: Place = {
  id: 'vesta',
  name: 'Vesta',
  need: 4.65,
  face: -105,
  requires: ['marsFuel'],
  inBelt: true,
  // Asteroids are about 2 million miles apart: https://science.nasa.gov/mission/dawn/faq/
  welcome: 'Welcome to Vesta! Asteroids are so far apart that we did not bump into any. Can you find its secrets?',
  facts: [
    {
      id: 'vesta-snowman',
      title: 'The Snowman',
      lat: 20,
      lon: -161,
      level: 'known',
      text: 'Scientists saw a snowman here too! They really call these three craters the Snowman.',
      source: 'https://science.nasa.gov/photojournal/views-of-the-snowman/',
      clue: {
        text: 'Find the snowman! It is three craters in a row. One is big, one is medium, and one is small.',
        sketch:
          'M12 68a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M46 37a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M70 13a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
        where: [{ lat: 20, lon: -161, size: 16 }],
      },
    },
    {
      id: 'vesta-grooves',
      title: 'Giant grooves',
      lat: 0,
      lon: -100,
      level: 'known',
      text: 'Long grooves go around the middle of Vesta. The biggest one is bigger than the Grand Canyon!',
      source: 'https://science.nasa.gov/solar-system/asteroids/4-vesta/',
      clue: {
        text: 'Find the long lines that wrap around Vesta, like a belt.',
        sketch: 'M7 50a43 43 0 1 0 86 0a43 43 0 1 0 -86 0M9 40q41 17 82 0M7 53q43 17 86 0',
        where: [-150, -130, -110, -90, -70, -50, -30].map((lon) => ({ lat: 0, lon, size: 12 })),
      },
    },
    {
      id: 'vesta-crash',
      title: 'Giant mountain',
      lat: -75,
      lon: -59,
      level: 'known',
      text: 'Crash! Something huge hit Vesta and left this giant hole. The mountain in the middle is more than twice as tall as Mount Everest!',
      source: 'https://www.jpl.nasa.gov/news/new-view-of-vesta-mountain-from-nasas-dawn-mission/',
      clue: {
        text: 'Find a giant mountain, standing in the middle of a giant hole. Did you look at every side of Vesta?',
        sketch: 'M4 60a46 24 0 1 0 92 0a46 24 0 1 0 -92 0M26 64L50 18L74 64',
        where: [{ lat: -75, lon: -59, size: 17 }],
      },
    },
    {
      id: 'vesta-gullies',
      title: 'Cornelia crater',
      lat: -9,
      lon: -135,
      level: 'think',
      text: 'A little water may have flowed here for a short time. It could have washed mud down the sides of this crater!',
      source: 'https://www.jpl.nasa.gov/news/gullies-on-vesta-suggest-past-water-mobilized-flows/',
      clue: {
        text: 'Find a crater with stripes running down its sides, like muddy slides.',
        sketch:
          'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M50 8V32M50 92V68M8 50H32M92 50H68M20 20L37 37M80 80L63 63M80 20L63 37M20 80L37 63',
        where: [{ lat: -9, lon: -135, size: 16 }],
      },
    },
    {
      id: 'vesta-meteorites',
      title: 'Pieces on Earth',
      lat: -35,
      lon: 170,
      level: 'known',
      text: 'Some pieces of Vesta broke off and flew all the way to Earth. People have found them on the ground!',
      source: 'https://science.nasa.gov/mission/dawn/science/vesta/',
    },
  ],
  world: {
    weight: 0.025,
    air: false,
    ground: '#b3aa9a',
    rock: '#766d62',
    layers: ['#bdb4a4', '#a2988a', '#887e73', '#70675f'],
    cave: '#1d1628',
    sky: 'space',
  },
  land: {
    gravity: 1.2,
    intro: 'Vesta is small, so it only pulls a little. Hold the button to slow down, and land gently!',
    landed: 'You landed on an asteroid! Tap the astronaut to jump. You are so light here that you go way, way up!',
  },
  puzzle: {
    kind: 'dig',
    // Dawn measured iron in the rocks: https://www.jpl.nasa.gov/news/dawn-sees-hydrated-minerals-on-giant-asteroid/
    intro: 'The rocks on Vesta have iron in them. Iron is a strong metal! The orange lights show where it is hiding.',
    treasure: { name: 'iron', color: '#f0a15e', glow: '#8a3d12', clue: '#e8a468' },
    twists: ['boom'],
    reward: 'ionEngine',
    rewardName: 'Ion engine',
    steps: [
      'Get the iron out of the rocks, and build a new engine.',
      'An ion engine has no fire. It uses electricity to shoot out tiny bits of gas!',
      'It pushes as softly as a piece of paper in your hand. But it keeps going for years, so you get super fast!',
      'A real robot named Dawn used ion engines to visit both Vesta and Ceres!',
    ],
    source: 'https://science.nasa.gov/mission/dawn/technology/ion-propulsion/',
  },
}
