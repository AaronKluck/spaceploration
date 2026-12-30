import { ICE, type Place } from './place'

export const mercury: Place = {
  id: 'mercury',
  name: 'Mercury',
  need: 3.75,
  face: -20,
  requires: ['sunShield'],
  sun: 'hot',
  // https://science.nasa.gov/mercury/facts/
  welcome: 'Mercury is the closest planet to the Sun! Days are hotter than an oven, and nights are freezing!',
  facts: [
    {
      id: 'mercury-caloris',
      title: 'Caloris basin',
      lat: 21,
      lon: 162.7,
      level: 'known',
      text: 'Crash! Something huge hit Mercury here. Then lava filled up the hole. It is about as big as Alaska!',
      source: 'https://science.nasa.gov/photojournal/the-mighty-caloris/',
      clue: {
        text: 'Find the biggest crater of all! It is filled with smooth, orange ground.',
        sketch: 'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M50 42V24M57 46L72 36M57 54L72 64M50 58V76M43 54L28 64M43 46L28 36',
        where: [{ lat: 31.5, lon: 162.7, size: 18 }],
      },
      photo: {
        real: 'photos',
        note: 'Colors made stronger',
        alt: 'Caloris basin on Mercury: a giant round area of orange ground, with blue ground around it.',
        credit: 'NASA/Johns Hopkins APL/Carnegie Institution of Washington',
        page: 'https://science.nasa.gov/photojournal/all-about-that-basin/',
      },
    },
    {
      id: 'mercury-cliffs',
      title: 'Giant cliffs',
      lat: -36.5,
      lon: -76.5,
      level: 'known',
      text: 'Mercury is shrinking! Its inside cooled down and got smaller, so the ground cracked. That pushed up this giant cliff.',
      source: 'https://www.nasa.gov/missions/the-incredible-shrinking-mercury-is-active-after-all/',
      clue: {
        text: 'Find a long, wiggly cliff. It looks like a giant step in the ground!',
        sketch: 'M4 34q14 -12 28 0t28 0t36 -4M4 60q14 -12 28 0t28 0t36 -4M4 34V60M32 34V60M60 34V60M96 30V56M18 28V54M46 40V66M78 36V62',
        where: [
          { lat: -28, lon: -71, size: 16 },
          { lat: -46, lon: -80, size: 16 },
          { lat: -54, lon: -34, size: 17 },
          { lat: 9, lon: 97, size: 16 },
          { lat: -7, lon: 103, size: 16 },
        ],
      },
      photo: {
        real: 'photos',
        note: 'Arrows point at the cliff',
        alt: 'A long, wiggly cliff on Mercury. White arrows point at it.',
        credit: 'NASA/Johns Hopkins APL/Carnegie Institution of Washington',
        page: 'https://science.nasa.gov/photojournal/enterprise-rupes/',
      },
    },
    {
      id: 'mercury-mouse',
      title: 'Space mouse',
      // Beside the head, so it does not cover the mouse.
      lat: -50,
      lon: 100,
      level: 'known',
      text: 'It is a mouse! Space rocks made these three craters by accident. The big one is really named Disney!',
      source: 'https://science.nasa.gov/photojournal/m-e-r-c-see-you-real-soon-u-r-y-why-because-we-like-you/',
      clue: {
        text: 'Find a mouse hiding on Mercury! Look for a round head, with two round ears.',
        sketch: 'M23 62a27 27 0 1 0 54 0a27 27 0 1 0 -54 0M8 24a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M60 24a16 16 0 1 0 32 0a16 16 0 1 0 -32 0',
        where: [{ lat: -65, lon: 100, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'Three craters on Mercury that look like the head of a mouse with two round ears.',
        credit: 'NASA/Johns Hopkins APL/Carnegie Institution of Washington',
        page: 'https://science.nasa.gov/photojournal/mickey-mouse-spotted-on-mercury/',
      },
    },
    {
      id: 'mercury-ice',
      title: 'Secret ice',
      lat: 76,
      lon: 40,
      level: 'known',
      text: 'There is ice in here! Mercury is so close to the Sun, but the Sun never shines into these deep craters.',
      source: 'https://www.jpl.nasa.gov/news/nasa-spacecraft-finds-new-mercury-water-ice-evidence/',
      clue: {
        text: 'Find craters that are black inside. Can you see something shiny hiding in the dark?',
        sketch:
          'M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0M22 32H78M16 42H84M14 52H42M16 62H40M24 72H46M54 66L62 52L74 58L78 70L64 76z',
        // Mercury has them at both ends.
        where: [
          { lat: 87, lon: 60, size: 17 },
          { lat: -86, lon: -134, size: 16 },
        ],
      },
      photo: {
        real: 'photos',
        note: 'Yellow shows the ice',
        alt: 'Craters near the north pole of Mercury. Yellow marks the ice inside the dark ones.',
        credit: 'NASA/Johns Hopkins APL/Carnegie Institution of Washington',
        page: 'https://science.nasa.gov/photojournal/water-ice-on-mercury/',
      },
    },
    {
      id: 'mercury-day',
      title: 'The longest day',
      // In sight of the last thing he finds.
      lat: 48,
      lon: 82,
      level: 'known',
      text: 'One day here is longer than a year! From one morning to the next, Mercury goes around the Sun two times.',
      source: 'https://science.nasa.gov/mercury/facts/',
    },
  ],
  world: {
    ground: '#a89a8d',
    rock: '#6b605b',
    // Something very dark covers most of the ice.
    layers: ['#a5968a', '#84776f', '#5d5455', '#4b454b'],
    cave: '#15111f',
    sky: 'space',
  },
  puzzle: {
    kind: 'mirrors',
    // Most of the ice is under something dark, but in the coldest places it is out in the open:
    // https://www.jpl.nasa.gov/news/nasa-spacecraft-finds-new-mercury-water-ice-evidence/
    // The mirrors are our own idea. Nobody has done this, so never say that a real robot did.
    intro: 'The Sun never shines into this crater, and there is ice inside! What if we bounce some sunlight in, with mirrors?',
    levels: [
      [{ mirrors: 1 }, { mirrors: 2, gentle: true }, { mirrors: 3, gentle: true }],
      // Stuck mirrors are new.
      [{ mirrors: 1, stuck: 1 }, { mirrors: 2, stuck: 1 }, { mirrors: 2, stuck: 2 }, { mirrors: 3, stuck: 2 }, { mirrors: 4, stuck: 1 }],
      // Half mirrors are new.
      [
        { mirrors: 1, halves: 1 },
        { mirrors: 1, halves: 2 },
        { mirrors: 2, halves: 1 },
        { mirrors: 2, stuck: 1, halves: 1 },
        { mirrors: 2, stuck: 1, halves: 2 },
        { mirrors: 3, halves: 2 },
        { mirrors: 4, stuck: 1, halves: 1 },
      ],
    ],
    reward: 'solarWings',
    rewardName: 'Giant solar wings',
    steps: [
      'You lit up the ice! It stays frozen because this crater is always in the shade.',
      // https://science.nasa.gov/mercury/facts/
      'But up in the sunshine, the light can be seven times brighter than on Earth! Solar wings catch light too, and turn it into electricity.',
      // https://science.nasa.gov/mission/juno/
      'Far away from the Sun it gets dim, so you need giant wings! A real robot named Juno took wings like these all the way to Jupiter!',
    ],
    source: 'https://www.nasa.gov/news-release/nasa-spacecraft-achieves-unprecedented-success-studying-mercury/',
  },
  dig: {
    treasure: ICE,
    twists: ['dark'],
    level: { boards: 1, treasures: 4, scans: 13, tricky: 1, spare: 3 },
    intro: 'It is always dark in this crater, and the ice hides under something black. Switch on your lamp, and let’s dig it up!',
    steps: [
      'You found the ice! On Mercury, most of it hides under a thin, dark blanket.',
      'The blanket keeps the ice cold. And nobody knows for sure what it is made of!',
    ],
    source: 'https://www.jhuapl.edu/PressRelease/121129',
  },
}
