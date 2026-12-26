import { WATER_TELESCOPE, type Place } from './place'

export const oberon: Place = {
  id: 'oberon',
  name: 'Oberon',
  need: 7,
  face: -30,
  moonOf: 'uranus',
  sideTrip: true,
  welcome: 'Welcome to Oberon! It is the farthest big moon of Uranus, and it is named after a fairy king.',
  facts: [
    {
      id: 'oberon-dark',
      title: 'Dark craters',
      lat: -46,
      lon: 44,
      level: 'think',
      text: 'What is that dark stuff inside? Maybe dirty, icy water came up from below and froze there!',
      source: 'https://science.nasa.gov/photojournal/oberon-at-voyager-closest-approach',
      clue: {
        text: 'Find a crater with a black floor, and bright lines all around it. It looks like spilled ink!',
        sketch:
          'M22 50a28 28 0 1 0 56 0a28 28 0 1 0 -56 0M32 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M36 44H64M34 50H66M36 56H64M50 18V4M50 82V96M18 50H4M82 50H96M28 28L16 16M72 28L84 16M28 72L16 84M72 72L84 84',
        where: [
          { lat: -46, lon: 44, size: 16 },
          { lat: -66, lon: 43, size: 13 },
          { lat: -58, lon: 112, size: 16 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'Two craters on Oberon with dark bottoms, and bright ground splashed all around them.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/oberon-at-voyager-closest-approach/',
      },
    },
    {
      id: 'oberon-mountain',
      title: 'A giant mountain',
      // The picture shows it on the edge of the moon, so where it stands on this side is our guess.
      lat: -28,
      lon: -112,
      level: 'known',
      // At least 6 kilometers. Denali is 6.2: https://science.nasa.gov/uranus/moons/oberon/
      text: 'This mountain is almost four miles tall! That is about as high as the tallest mountain in the United States.',
      source: 'https://science.nasa.gov/uranus/moons/oberon/',
      clue: {
        text: 'Find a super tall mountain with a white top, standing all alone.',
        sketch: 'M6 84L42 22L50 14L60 24L94 84zM34 38L44 44L50 36L58 44L68 38',
        where: [{ lat: -28, lon: -112, size: 16 }],
      },
      photo: {
        real: 'photo',
        note: 'It sticks out at the edge',
        alt: 'The edge of Oberon in front of black space, with one tall mountain that sticks out.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/oberon-at-voyager-closest-approach/',
      },
    },
    {
      id: 'oberon-canyon',
      title: 'Mommur Chasma',
      lat: -16,
      lon: -36,
      level: 'known',
      // https://en.wikipedia.org/wiki/Oberon_(moon)
      text: 'Oberon got a tiny bit bigger, long ago. Its icy ground could not stretch, so it cracked!',
      source: 'https://en.wikipedia.org/wiki/Oberon_(moon)',
      clue: {
        text: 'Find a long crack in the ground, like the crack in an egg.',
        sketch: 'M10 8L26 24L22 36L46 50L44 62L68 74L72 94M24 4L40 20L36 32L60 46L58 58L82 70L90 90',
        where: [
          { lat: -8, lon: -44, size: 14 },
          { lat: -23, lon: -30, size: 14 },
        ],
      },
    },
    {
      id: 'oberon-dark-half',
      title: 'Nobody knows',
      lat: 50,
      lon: -20,
      level: 'known',
      text: 'We have no pictures of this part at all! No robot has been back since 1986. Maybe you will go there one day!',
      source: 'https://science.nasa.gov/uranus/exploration/',
      clue: {
        text: 'Find the part of Oberon that is still a mystery. The map is empty there!',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M9 56Q20 48 30 56T52 54T74 58T91 54M50 8V52M30 13Q24 32 26 53M70 13Q76 32 74 56M13 32Q50 42 87 32M22 18Q50 26 78 18',
        where: [{ lat: 90, lon: 0, size: 52 }],
      },
    },
    {
      id: 'oberon-red',
      title: 'A red moon',
      lat: -8,
      lon: 150,
      level: 'known',
      text: 'Oberon is a little bit red! It is the reddest of the big moons of Uranus.',
      source: 'https://en.wikipedia.org/wiki/Oberon_(moon)',
      photo: {
        real: 'photo',
        alt: 'The whole moon Oberon, a little bit red, with bright and dark craters.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/oberon-at-voyager-closest-approach/',
      },
    },
  ],
  world: {
    // It pulls at 0.37 meters per second squared, and Earth at 9.81.
    weight: 0.0376,
    air: false,
    ground: '#a58475',
    rock: '#46332d',
    layers: ['#b39181', '#8f6f62', '#6d5248', '#4d3931'],
    cave: '#130d10',
    sky: 'space',
    inSky: { world: 'uranus', size: 7.1 },
  },
  land: {
    gravity: 1.4,
    intro: 'Oberon is the last big moon out here. Hold the button to slow down, and land gently!',
    landed: 'You landed on Oberon! Tap the astronaut to jump. Can you see Uranus?',
  },
  puzzle: {
    kind: 'dig',
    intro: 'It is super dark out here, so we can see faraway stars! Dig up clear ice, and we can make a giant telescope.',
    treasure: { name: 'clear ice', color: '#bff5ff', glow: '#1a8fb0', clue: '#cdf6ff' },
    twists: ['boom', 'tough'],
    icy: true,
    reward: WATER_TELESCOPE,
    rewardName: 'Liquid telescope',
    steps: [
      'Melt the ice. In space, water does not spill! It floats, and pulls itself into a smooth, round shape.',
      'A smooth, shiny shape like that can be the mirror of a telescope.',
      'Scientists at NASA are really working on telescopes made with liquid. Nobody has built a giant one yet!',
    ],
    source: 'https://www.nasa.gov/ames/flute/',
  },
}
