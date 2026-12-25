import { ION_ENGINE, type Place } from './place'

export const vesta: Place = {
  id: 'vesta',
  name: 'Vesta',
  need: 4.65,
  face: -150,
  requires: 'marsFuel',
  // Asteroids are about 2 million miles apart: https://science.nasa.gov/mission/dawn/faq/
  welcome: 'Welcome to Vesta! Asteroids are very far apart, so we did not bump into any. Tap the spots to explore. Then land!',
  facts: [
    {
      id: 'vesta-crash',
      title: 'Giant crater',
      lat: -75,
      lon: -59,
      level: 'known',
      text: 'Crash! Something huge hit Vesta and left this giant hole. The mountain in the middle is more than twice as tall as Mount Everest!',
      source: 'https://www.jpl.nasa.gov/news/new-view-of-vesta-mountain-from-nasas-dawn-mission/',
    },
    {
      id: 'vesta-grooves',
      title: 'Giant grooves',
      lat: 0,
      lon: -100,
      level: 'known',
      text: 'Long grooves go around the middle of Vesta. The biggest one is bigger than the Grand Canyon!',
      source: 'https://science.nasa.gov/solar-system/asteroids/4-vesta/',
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
    {
      id: 'vesta-lava',
      title: 'Old lava',
      lat: 28,
      lon: 95,
      level: 'known',
      text: 'Vesta used to be so hot that rock melted! Lava flowed here, long, long ago.',
      source:
        'https://science.nasa.gov/missions/hubble/asteroid-or-mini-planet-hubble-maps-the-ancient-surface-of-vesta/',
    },
    {
      id: 'vesta-gullies',
      title: 'Cornelia crater',
      lat: -9,
      lon: -135,
      level: 'think',
      text: 'A little water may have flowed here for a short time. It could have washed mud down the sides of this crater!',
      source: 'https://www.jpl.nasa.gov/news/gullies-on-vesta-suggest-past-water-mobilized-flows/',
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
  dig: {
    // Dawn measured iron in the rocks: https://www.jpl.nasa.gov/news/dawn-sees-hydrated-minerals-on-giant-asteroid/
    intro: 'The rocks on Vesta have iron in them. Iron is a strong metal! Orange blocks mean iron is close.',
    treasure: { name: 'iron', color: '#f0a15e', glow: '#8a3d12', clue: '#e8a468' },
    reward: ION_ENGINE,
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
