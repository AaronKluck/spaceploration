import { FUEL_STOP, ICE, type Place } from './place'

export const ceres: Place = {
  id: 'ceres',
  name: 'Ceres',
  need: 4.9,
  face: -75,
  requires: ['ionEngine'],
  inBelt: true,
  welcome: 'Welcome to Ceres! It is a dwarf planet, just like Pluto. It is the biggest thing in the asteroid belt!',
  facts: [
    {
      id: 'ceres-salt',
      title: 'Bright spots',
      // On the rim, so it does not cover the salt.
      lat: 27,
      lon: -126,
      level: 'known',
      text: 'These bright spots are salt! Salty water came up from deep inside. The water dried up, and the salt stayed here.',
      source: 'https://www.jpl.nasa.gov/news/mystery-solved-bright-areas-on-ceres-come-from-salty-water-below/',
      clue: {
        text: 'Find something bright and white, shining inside a crater. What could it be?',
        sketch:
          'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M28 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M62 38a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M62 60a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
        where: [{ lat: 20, lon: -121, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Occator crater on Ceres, with shining white spots of salt in the middle of dark ground.',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA/PSI',
        page: 'https://science.nasa.gov/photojournal/occator-crater-and-ceres-brightest-spots/',
      },
    },
    {
      id: 'ceres-mountain',
      title: 'Lonely mountain',
      lat: -10.5,
      lon: -44,
      level: 'think',
      text: 'This lonely mountain could be an ice volcano! It may have squeezed out cold, salty mud, not hot lava.',
      source:
        'https://www.nasa.gov/missions/nasa-discovers-lonely-mountain-on-ceres-likely-a-salty-mud-cryovolcano/',
      clue: {
        text: 'Find a mountain that stands all alone. It has bright stripes down its sides.',
        sketch: 'M4 80H96M18 80L42 26Q50 18 58 26L82 80M42 40L34 66M50 36V68M58 40L66 66',
        where: [{ lat: -10.5, lon: -44, size: 16 }],
      },
      photo: {
        real: 'model',
        note: 'Drawn taller, stronger colors',
        alt: 'The lonely mountain Ahuna Mons on Ceres, with bright stripes running down its steep sides.',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
        page: 'https://science.nasa.gov/photojournal/ahuna-mons-side-view/',
      },
    },
    {
      id: 'ceres-pancake',
      title: 'Kerwan crater',
      lat: -11,
      lon: 124,
      level: 'known',
      text: 'This is the biggest crater on Ceres. Over a long, long time it got soft and flat, like a pancake!',
      source: 'https://science.nasa.gov/photojournal/kerwan-in-full/',
      clue: {
        text: 'Find a giant pancake! It is a huge, flat crater, with a little crater right in the middle.',
        sketch: 'M5 50a45 45 0 1 0 90 0a45 45 0 1 0 -90 0M41 50a9 9 0 1 0 18 0a9 9 0 1 0 -18 0',
        where: [{ lat: -11, lon: 124, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'Kerwan crater on Ceres: a huge, flat, round area with a small crater in the middle.',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
        page: 'https://science.nasa.gov/photojournal/kerwan-in-full/',
      },
    },
    {
      id: 'ceres-ice',
      title: 'Hidden ice',
      lat: 76,
      lon: -60,
      level: 'known',
      text: 'The Sun never shines inside some craters here. They are so cold that ice can hide there!',
      source: 'https://www.jpl.nasa.gov/news/where-is-the-ice-on-ceres-new-nasa-dawn-findings/',
      clue: {
        text: 'Find the darkest crater of all. It is black inside, because the Sun never shines in there.',
        sketch: 'M10 50a40 40 0 1 0 80 0a40 40 0 1 0 -80 0M22 40H78M18 50H82M22 60H78M30 30H70M30 70H70M42 20H58M42 80H58',
        where: [{ lat: 76, lon: -60, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'A crater near the north pole of Ceres. It is completely black inside.',
        credit: 'NASA/JPL-Caltech/UCLA/MPS/DLR/IDA',
        page: 'https://science.nasa.gov/photojournal/ceres-persistent-shadow-animation/',
      },
    },
    {
      id: 'ceres-life',
      title: 'Could anything live here?',
      lat: -46,
      lon: -111,
      level: 'think',
      text: 'Tiny living things could have lived inside Ceres once, because it has water. Nobody has found any yet!',
      source: 'https://science.nasa.gov/dwarf-planets/ceres/facts/',
    },
  ],
  world: {
    // An astronaut there weighs 3% of what they weigh on Earth: https://science.nasa.gov/mission/dawn/faq/
    weight: 0.029,
    air: false,
    ground: '#7d7776',
    rock: '#4a4546',
    layers: ['#827b7a', '#6d6768', '#5b5659', '#4a474c'],
    cave: '#120f22',
    sky: 'space',
  },
  land: {
    gravity: 1.3,
    intro: 'The ground on Ceres is dark, and the salt is bright. Hold the button to slow down!',
    landed: 'You landed on a dwarf planet! Tap the astronaut to jump. You are super light here too!',
  },
  puzzle: {
    kind: 'dig',
    intro: 'Ceres has salty ice under the ground. Find all of it!',
    treasure: { ...ICE, name: 'salty ice', color: '#e2f6f4' },
    twists: ['tough', 'boom'],
    reward: FUEL_STOP,
    rewardName: 'Fuel stop',
    steps: [
      'Melt the salty ice, and take out the salt.',
      'Zap the clean water to make ice fuel and oxygen. Fill up the big tanks!',
      // A real plan, though only on paper: https://arxiv.org/abs/2609.40011
      'Now Ceres has a fuel stop! Some scientists really want to make fuel here one day.',
    ],
    source: 'https://science.nasa.gov/mission/dawn/science/ceres/',
  },
}
