import { FUEL_STOP, SULFUR_BRICKS, type Place } from './place'

export const io: Place = {
  id: 'io',
  name: 'Io',
  need: 4.9,
  face: -25,
  requires: FUEL_STOP,
  moonOf: 'jupiter',
  sideTrip: true,
  welcome: 'Welcome to Io! It has more volcanoes going off than any other world in the solar system. Can you find them?',
  facts: [
    {
      id: 'io-ring',
      title: 'Pele’s red ring',
      lat: -19,
      lon: 105,
      level: 'known',
      text: 'A volcano named Pele made this giant ring! It shoots red sulfur way up high, and then it falls down all around.',
      source: 'https://science.nasa.gov/photojournal/pele-plume-deposit-on-io/',
      clue: {
        text: 'Find a giant red ring, with a volcano in the middle.',
        sketch: 'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M18 50a32 32 0 1 0 64 0a32 32 0 1 0 -64 0M36 62L46 42H54L64 62z',
        where: [{ lat: -19, lon: 105, size: 17 }],
      },
    },
    {
      id: 'io-faithful',
      title: 'Prometheus',
      lat: -1.5,
      lon: -153,
      level: 'known',
      text: 'This volcano is named Prometheus. For 20 years, it was going off every time a robot looked at it!',
      source: 'https://www.jpl.nasa.gov/news/new-galileo-images-reveal-hawaiian-style-volcano-on-io/',
      clue: {
        text: 'Find a small, dark volcano with a bright white ring, like a donut with sugar on it.',
        sketch: 'M12 50a38 38 0 1 0 76 0a38 38 0 1 0 -76 0M30 50a20 20 0 1 0 40 0a20 20 0 1 0 -40 0M44 50a6 6 0 1 0 12 0a6 6 0 1 0 -12 0',
        where: [{ lat: -1.5, lon: -153, size: 16 }],
      },
    },
    {
      id: 'io-lake',
      title: 'Loki’s lava lake',
      lat: 13,
      lon: 51,
      level: 'known',
      text: 'This is a lake full of lava, and it has islands! It is so long that it would take two hours to drive past it.',
      // 127 miles long, so about two hours at 60 miles per hour.
      source: 'https://www.jpl.nasa.gov/news/nasas-juno-gives-aerial-views-of-mountain-lava-lake-on-io/',
      clue: {
        text: 'Find a black lake with an island in it. Do not go swimming, because it is lava!',
        sketch: 'M6 50a44 36 0 1 0 88 0a44 36 0 1 0 -88 0M32 50q4 -16 20 -14q18 2 16 16q-4 14 -20 12q-16 0 -16 -14',
        where: [{ lat: 13, lon: 51, size: 16 }],
      },
    },
    {
      id: 'io-flow',
      title: 'Masubi',
      lat: -47,
      lon: -56,
      level: 'known',
      text: 'This is the longest lava flow in the solar system that is still going! A robot named Juno saw it get even bigger.',
      source: 'https://science.nasa.gov/photojournal/nasas-juno-sees-changes-at-masubi',
      clue: {
        text: 'Find a long, dark river with arms. It is not water, it is lava!',
        sketch: 'M4 56Q18 34 34 54T64 52T96 48M4 66Q18 44 34 64T64 62T96 58M50 56L74 24L82 28L60 54M56 62L82 86L88 80L66 60',
        where: [{ lat: -47, lon: -56, size: 17 }],
      },
    },
    {
      id: 'io-tug',
      title: 'Tug of war',
      lat: 42,
      lon: 5,
      level: 'known',
      text: 'Jupiter pulls Io one way, and two other moons pull it the other way. That tug of war is why it has so many volcanoes!',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/io/',
    },
  ],
  world: {
    // It pulls at 1.80 meters per second squared, and Earth at 9.81.
    weight: 0.183,
    air: false,
    ground: '#e3c04a',
    rock: '#7a4326',
    layers: ['#ecd25c', '#d9a93c', '#b5702f', '#7a3f26'],
    cave: '#2a0f0a',
    sky: 'space',
    // The closer the moon, the bigger Jupiter looks. Europa sets the size, and the other moons follow from it.
    inSky: { world: 'jupiter', size: 27 },
  },
  land: {
    gravity: 1.7,
    ledges: 3,
    intro: 'Io is covered in yellow sulfur from its volcanoes. Hold the button to slow down, and land gently!',
    landed: 'You landed on Io, the volcano moon! Tap the astronaut to jump.',
  },
  dig: {
    intro: 'Dig up some yellow sulfur! But look out: on Io, gas from the volcanoes blasts out of the ground.',
    treasure: { name: 'sulfur', color: '#ffe14d', glow: '#b07a00', clue: '#ffe680' },
    // Real gas: a cloud of it stands over Prometheus.
    twists: ['tough', 'gas'],
    reward: SULFUR_BRICKS,
    rewardName: 'Sulfur bricks',
    steps: [
      'Melt the sulfur, and mix in some crushed rock.',
      'Let it cool, and it turns into hard bricks! You do not even need water.',
      'Scientists tested bricks like these on Earth, for building on the Moon one day.',
    ],
    source: 'https://ntrs.nasa.gov/citations/20080022947',
  },
}
