import { SODA_MAKER, type Place } from './place'

export const ariel: Place = {
  id: 'ariel',
  name: 'Ariel',
  need: 7,
  face: -60,
  moonOf: 'uranus',
  sideTrip: true,
  welcome: 'Welcome to Ariel! It is the brightest of the big moons of Uranus. Look at all those canyons!',
  facts: [
    {
      id: 'ariel-laica',
      title: 'Laica crater',
      lat: -24,
      lon: 62,
      level: 'think',
      text: 'Why is this little crater so bright? The crash could have splashed out clean ice from under the ground!',
      source: 'https://en.wikipedia.org/wiki/Ariel_(moon)',
      clue: {
        text: 'Find a small crater that shines bright white, like a star!',
        sketch: 'M32 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M50 26V6M50 74V94M26 50H6M74 50H94M33 33L18 18M67 33L82 18M33 67L18 82M67 67L82 82',
        where: [{ lat: -24, lon: 62, size: 15 }],
      },
    },
    {
      id: 'ariel-road',
      title: 'Smooth valleys',
      lat: -13,
      lon: 12,
      level: 'think',
      text: 'Something filled up these valleys and made them smooth. It could have been slushy ice, like a super cold smoothie!',
      source: 'https://en.wikipedia.org/wiki/Ariel_(moon)',
      clue: {
        text: 'Find a wide, smooth valley with a dark line down the middle. It looks like a road!',
        sketch: 'M4 74Q40 60 96 62M4 26Q40 12 96 14M4 50Q40 36 96 38M12 82L20 92M40 74L46 84M70 71L74 82',
        where: [
          { lat: -16, lon: -20, size: 14 },
          { lat: -12, lon: 11, size: 14 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'Wide, smooth valleys on Ariel. One has a thin line down the middle, like a road.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/ariels-transecting-valleys/',
      },
    },
    {
      id: 'ariel-kachina',
      title: 'Kachina Chasma',
      lat: -33,
      lon: -112,
      level: 'known',
      // 622 kilometers: that is 386 miles
      text: 'This is the longest canyon on Ariel. A car on the highway would need more than five hours to drive from end to end!',
      source: 'https://en.wikipedia.org/wiki/Ariel_(moon)',
      clue: {
        text: 'Find the longest, darkest canyon of all! It is far away from the other ones.',
        sketch: 'M6 22L24 26L38 42L58 48L72 66L94 78M4 34L20 38L34 56L54 62L68 80L90 92M46 12a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M14 72a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',
        where: [
          { lat: -22, lon: -126, size: 13 },
          { lat: -33, lon: -112, size: 14 },
          { lat: -42, lon: -94, size: 13 },
        ],
      },
      photo: {
        real: 'photos',
        alt: 'A very long canyon with bright walls across the top of Ariel.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/ariels-densely-pitted-surface/',
      },
    },
    {
      id: 'ariel-yangoor',
      title: 'Yangoor crater',
      lat: -68,
      lon: -80,
      level: 'known',
      text: 'This is the biggest crater we have found on Ariel. After the crash, the icy ground moved and squished it!',
      source: 'https://en.wikipedia.org/wiki/Ariel_(moon)',
      clue: {
        text: 'Find a crater that is half gone! Wavy lines are covering one side of it.',
        sketch: 'M50 14a36 36 0 1 0 0 72M50 26a24 24 0 1 0 0 48M56 8Q64 22 56 36T56 64T56 92M70 8Q78 22 70 36T70 64T70 92M84 8Q92 22 84 36T84 64T84 92',
        where: [{ lat: -68, lon: -80, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'A big, squished crater on Ariel, shaped like an egg.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/ariels-densely-pitted-surface/',
      },
    },
    {
      id: 'ariel-dry-ice',
      title: 'Dry ice',
      lat: 8,
      lon: -96,
      level: 'known',
      // https://ui.adsabs.harvard.edu/abs/2024ApJ...970L..29C/abstract
      text: 'The giant Webb telescope found dry ice on this side! It is so cold that it can freeze your skin. Never touch it!',
      source: 'https://ui.adsabs.harvard.edu/abs/2024ApJ...970L..29C/abstract',
    },
  ],
  world: {
    // It pulls at 0.25 meters per second squared, and Earth at 9.81.
    weight: 0.0254,
    air: false,
    ground: '#d8d0c4',
    rock: '#6f665d',
    layers: ['#e0d9cd', '#beb5a8', '#978d81', '#6f665d'],
    cave: '#141219',
    sky: 'space',
    inSky: { world: 'uranus', size: 22 },
  },
  land: {
    gravity: 1.3,
    intro: 'Ariel is full of deep canyons. Hold the button to slow down, and land gently!',
    landed: 'You landed on Ariel! Tap the astronaut to jump over the bright ice.',
  },
  puzzle: {
    kind: 'dig',
    intro: 'There is a special kind of ice on Ariel, named dry ice. Dig some up, and we can make fizzy drinks!',
    treasure: { name: 'dry ice', color: '#f2f6ff', glow: '#5b74c9', clue: '#dfe8ff' },
    twists: ['tough'],
    icy: true,
    reward: SODA_MAKER,
    rewardName: 'Soda machine',
    steps: [
      'Dry ice is not made of water. When it warms up, it skips the puddle and turns right into gas!',
      'Squeeze that gas into cold water, and the water gets full of bubbles.',
      'It is the same gas that makes real soda fizzy. Burp!',
    ],
    // Dry ice: https://en.wikipedia.org/wiki/Dry_ice
    source: 'https://en.wikipedia.org/wiki/Carbonated_water',
  },
}
