import { TOOL_PRINTER, type Place } from './place'

export const umbriel: Place = {
  id: 'umbriel',
  name: 'Umbriel',
  need: 7,
  face: 70,
  moonOf: 'uranus',
  sideTrip: true,
  welcome: 'Welcome to Umbriel! It is the darkest of the big moons of Uranus. But something here is shiny!',
  facts: [
    {
      id: 'umbriel-ring',
      title: 'The bright ring',
      lat: -8,
      lon: -86,
      level: 'think',
      text: 'What is this shiny ring? Scientists are not sure! It could be frost at the bottom of a crater.',
      source: 'https://science.nasa.gov/uranus/moons/umbriel/',
      clue: {
        text: 'Find a bright, white ring on the dark ground. It looks like a donut!',
        sketch: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0M32 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M22 34l5 4M50 18v6M78 34l-5 4M78 66l-5 -4M50 82v-6M22 66l5 -4',
        where: [{ lat: -8, lon: -86, size: 16 }],
      },
      photo: {
        real: 'photo',
        note: 'The ring is at the top',
        alt: 'The dark moon Umbriel with a shiny white ring at its top edge, seen from the side.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/umbriel-at-closest-approach/',
      },
    },
    {
      id: 'umbriel-dots',
      title: 'Bright peaks',
      lat: -4,
      lon: -40,
      level: 'known',
      // Vuver and Skynd: https://en.wikipedia.org/wiki/Umbriel
      text: 'When a really big space rock hits, the ground in the middle rises up again. That makes a mountain inside the crater!',
      source: 'https://en.wikipedia.org/wiki/Complex_crater',
      clue: {
        text: 'Find two craters side by side, each with a white dot in the middle. They look like eyes!',
        sketch: 'M4 52a21 21 0 1 0 42 0a21 21 0 1 0 -42 0M54 48a21 21 0 1 0 42 0a21 21 0 1 0 -42 0M19 52a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M69 48a6 6 0 1 0 12 0a6 6 0 1 0 -12 0',
        where: [{ lat: -4, lon: -39, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'Two craters at the edge of Umbriel, each with a bright mountain in the middle.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/umbriel-at-closest-approach/',
      },
    },
    {
      id: 'umbriel-wokolo',
      title: 'Wokolo',
      lat: -32,
      lon: 4,
      level: 'known',
      // 210 of 1,170 kilometers.
      text: 'This is the biggest crater we have found on Umbriel. Five of them in a row would almost reach across the whole moon!',
      source: 'https://en.wikipedia.org/wiki/Umbriel',
      clue: {
        text: 'Find the biggest crater of all! Some little craters are sitting inside it.',
        sketch: 'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M16 50a34 34 0 1 0 68 0a34 34 0 1 0 -68 0M34 60a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M58 38a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M60 58a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
        where: [{ lat: -32, lon: 4, size: 16 }],
      },
    },
    {
      id: 'umbriel-pair',
      title: 'Alberich and Fin',
      lat: -36,
      lon: 43,
      level: 'known',
      text: 'Two space rocks crashed right beside each other here! These craters are named after spooky spirits from old stories.',
      source: 'https://en.wikipedia.org/wiki/Umbriel',
      clue: {
        text: 'Find two craters that touch each other, like the number eight!',
        sketch: 'M20 32a26 26 0 1 0 52 0a26 26 0 1 0 -52 0M30 32a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M36 75a20 20 0 1 0 40 0a20 20 0 1 0 -40 0M44 75a12 12 0 1 0 24 0a12 12 0 1 0 -24 0',
        where: [{ lat: -36, lon: 43, size: 15 }],
      },
    },
    {
      id: 'umbriel-name',
      title: 'A grumpy name',
      lat: -46,
      lon: 132,
      level: 'known',
      text: 'Umbriel is named after a grumpy little spirit in an old poem. A good name for such a dark moon!',
      source: 'https://science.nasa.gov/uranus/moons/umbriel/',
    },
  ],
  world: {
    // It pulls at 0.25 meters per second squared, and Earth at 9.81.
    weight: 0.0257,
    air: false,
    ground: '#6b6661',
    rock: '#2f2c2b',
    layers: ['#6b6661', '#57524e', '#45413e', '#353231'],
    cave: '#0b0b12',
    sky: 'space',
    inSky: { world: 'uranus', size: 15.6 },
  },
  land: {
    gravity: 1.3,
    intro: 'It is so dark down there! Hold the button to slow down, and land gently!',
    landed: 'You landed on Umbriel! Tap the astronaut to jump around in the dark.',
  },
  puzzle: {
    kind: 'dig',
    // "Rock and carbonaceous material including heavy organic compounds": https://en.wikipedia.org/wiki/Umbriel
    intro: 'There could be lots of carbon in the ground here. Pencils have it too! Let’s dig, and see what we can make.',
    treasure: { name: 'carbon', color: '#8d7bff', glow: '#3c2bb0', clue: '#c9c0ff' },
    twists: ['boom'],
    icy: true,
    reward: TOOL_PRINTER,
    steps: [
      'Plastic is made mostly of carbon. So carbon is great for making things!',
      'A 3D printer melts plastic and draws with it, one thin layer on top of another.',
      'It works in space, too! Astronauts really printed a wrench on the space station.',
    ],
    source: 'https://www.nasa.gov/missions/station/space-station-3-d-printer-builds-ratchet-wrench-to-complete-first-phase-of-operations/',
  },
}
