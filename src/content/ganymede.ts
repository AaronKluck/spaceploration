import { ICE, ICE_RADAR, type Place } from './place'

export const ganymede: Place = {
  id: 'ganymede',
  name: 'Ganymede',
  need: 6.9,
  face: 90,
  moonOf: 'jupiter',
  sideTrip: true,
  welcome: 'Welcome to Ganymede, the biggest moon in the solar system! It is even bigger than the planet Mercury!',
  facts: [
    {
      id: 'ganymede-dark',
      title: 'Galileo Regio',
      lat: 36,
      lon: -138,
      level: 'known',
      text: 'The dark ground is really, really old. Space rocks have been crashing into it for a very long time!',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/ganymede/',
      clue: {
        text: 'Find the biggest dark patch of all. It is almost round.',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M26 42q4 -20 26 -18q24 2 22 26q-2 22 -26 22q-24 -2 -22 -30M34 40H64M30 48H70M32 56H68M40 64H62',
        where: [{ lat: 36, lon: -138, size: 20 }],
      },
    },
    {
      id: 'ganymede-stripes',
      title: 'Long grooves',
      lat: -14,
      lon: 41,
      level: 'think',
      text: 'The ice may have been stretched here, and that could have made all these long lines.',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/ganymede/facts/',
      clue: {
        text: 'Find ground full of stripes, like someone pulled a giant comb across it.',
        sketch: 'M8 30L70 6M8 46L88 14M10 62L94 30M14 78L94 46M26 90L92 64M46 96L88 80',
        where: [
          { lat: -14, lon: 41, size: 17 },
          { lat: 3, lon: -98, size: 16 },
          { lat: -22, lon: -165, size: 16 },
        ],
      },
    },
    {
      id: 'ganymede-splash',
      title: 'Tros',
      // Below the crater, so it does not cover it.
      lat: 3,
      lon: -27,
      level: 'known',
      text: 'Crash! Something hit Ganymede here, and splashed clean, bright ice all over the place.',
      source: 'https://science.nasa.gov/photojournal/bright-ray-craters-in-ganymedes-northern-hemisphere/',
      clue: {
        text: 'Find a bright white splash, like where a snowball hit a wall.',
        sketch: 'M38 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M50 30L46 4L56 20M68 42L94 30L76 50M64 66L82 92L60 74M36 66L14 84L30 60M32 44L6 34L34 36',
        where: [{ lat: 11, lon: -27, size: 16 }],
      },
    },
    {
      id: 'ganymede-frost',
      title: 'Frosty ends',
      lat: 80,
      lon: 20,
      level: 'known',
      text: 'It is so cold at both ends of Ganymede that frost covers the ground!',
      source: 'https://science.nasa.gov/photojournal/ganymedes-trailing-hemisphere',
      clue: {
        text: 'Find a big, frosty white cap. Ganymede has one at each end!',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M20 21q8 12 16 4t14 5t14 -5t16 -4M20 79q8 -12 16 -4t14 -5t14 5t16 4',
        where: [
          { lat: 88, lon: 20, size: 18 },
          { lat: -88, lon: 20, size: 18 },
        ],
      },
    },
    {
      id: 'ganymede-magnet',
      title: 'A magnet moon',
      lat: 46,
      lon: 60,
      level: 'known',
      text: 'Ganymede is the only moon that is a giant magnet! That gives it glowing lights around both ends.',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/ganymede/facts/',
    },
  ],
  world: {
    // It pulls at 1.43 meters per second squared, and Earth at 9.81.
    weight: 0.146,
    air: false,
    ground: '#c3bbae',
    rock: '#665b51',
    layers: ['#cbc6bc', '#a59d91', '#7f776d', '#5e5850'],
    cave: '#14121f',
    sky: 'space',
    inSky: { world: 'jupiter', size: 10.7 },
  },
  land: {
    gravity: 1.6,
    intro: 'Ganymede has old, dark ground and newer, bright ground. Hold the button to slow down, and land gently!',
    landed: 'You landed on the biggest moon in the solar system! Tap the astronaut to jump.',
  },
  puzzle: {
    kind: 'dig',
    intro: 'There could be a giant ocean deep under Ganymede! Dig up some ice to find out more.',
    treasure: ICE,
    twists: ['tough'],
    icy: true,
    reward: ICE_RADAR,
    rewardName: 'Ice radar',
    steps: [
      'The ice goes down for miles and miles. We can not dig that deep!',
      'But radar can look under the ground without digging.',
      'A real robot named Juice is on its way to Jupiter right now. It has a radar, to look under the ice!',
      'Now you have a radar too! It can help you find things when you dig.',
    ],
    // Launched in 2023, and gets there in 2031.
    source: 'https://www.esa.int/Science_Exploration/Space_Science/Juice/Juice_factsheet',
  },
}
