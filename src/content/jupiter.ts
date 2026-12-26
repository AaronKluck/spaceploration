import { FUEL_STOP, SLINGSHOT, type Sight } from './place'

/** The storms with a clue, and the holes in the clouds, are painted in src/world/worlds.ts. */
const PEARLS = [100, 111, 122, 133, 144, 155, 166, 177]
const HOLES = Array.from({ length: 10 }, (_, i) => -170 + i * 36)

/** All gas and clouds, so he looks at it from above and then lands on one of its moons. */
export const jupiter: Sight = {
  id: 'jupiter',
  name: 'Jupiter',
  // From the fuel stop on Ceres, with full tanks.
  need: 6.9,
  face: 60,
  requires: [FUEL_STOP, 'solarWings'],
  // Juno needs huge solar panels there: https://science.nasa.gov/mission/juno/
  sun: 'dim',
  // https://science.nasa.gov/jupiter/jupiter-facts/
  welcome: 'Welcome to Jupiter, the biggest planet! It is made of gas, so there is no ground to land on. But we can throw a probe with its gravity, or visit its moons!',
  facts: [
    {
      id: 'jupiter-spot',
      title: 'Great Red Spot',
      lat: -22,
      lon: -60,
      level: 'known',
      text: 'This is a giant storm, and it is bigger than Earth! It has been blowing for hundreds of years.',
      source: 'https://science.nasa.gov/jupiter/jupiter-facts/',
      clue: {
        text: 'Find a giant red storm. It looks like a big eye, staring at you!',
        sketch: 'M4 50a46 30 0 1 0 92 0a46 30 0 1 0 -92 0M20 50a30 18 0 1 0 60 0a30 18 0 1 0 -60 0M38 50a12 6 0 1 0 24 0a12 6 0 1 0 -24 0',
        where: [{ lat: -22, lon: -60, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'The Great Red Spot on Jupiter: a huge, red, oval storm with swirls inside.',
        credit: 'NASA/JPL/Cornell University',
        page: 'https://science.nasa.gov/photojournal/true-color-of-jupiters-great-red-spot/',
      },
    },
    {
      id: 'jupiter-pearls',
      title: 'String of Pearls',
      lat: -41,
      lon: 144,
      level: 'known',
      text: 'These white dots are huge storms, spinning round and round. Scientists really call them the String of Pearls!',
      source: 'https://www.jpl.nasa.gov/images/pia21219-juno-captures-jupiter-pearl/',
      clue: {
        text: 'Find a row of white dots, like beads on a necklace.',
        sketch:
          'M3 34a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M23 46a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M43 50a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M63 46a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M82 34a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',
        where: PEARLS.map((lon) => ({ lat: -41, lon, size: 13 })),
      },
      photo: {
        real: 'photos',
        alt: 'A row of small white storms on Jupiter, like beads on a string.',
        credit: 'NASA/ESA/GSFC/UCBerkeley/JPL-Caltech/STScI',
        page: 'https://science.nasa.gov/photojournal/spinning-jupiter-and-global-map/',
      },
    },
    {
      id: 'jupiter-holes',
      title: 'Holes in the clouds',
      lat: 7,
      lon: 10,
      level: 'known',
      text: 'These dark patches are holes in the clouds! A real robot fell into one, to find out what is inside Jupiter.',
      source: 'https://www.jpl.nasa.gov/news/hot-spots-ride-a-merry-go-round-on-jupiter/',
      clue: {
        text: 'Find a dark blue patch. It is a hole in the clouds!',
        sketch: 'M4 24q23 -12 46 0t46 0M4 80q23 -12 46 0t46 0M18 52q10 -16 34 -13q28 -2 31 12q-6 15 -34 13q-26 2 -31 -12zM32 48h34M36 56h28',
        where: HOLES.map((lon) => ({ lat: 7, lon, size: 14 })),
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'A dark blue patch between the bright clouds of Jupiter.',
        credit: 'NASA/JPL-Caltech',
        page: 'https://science.nasa.gov/photojournal/e4-true-and-false-color-hot-spot-mosaic/',
      },
    },
    {
      id: 'jupiter-flower',
      title: 'Ring of storms',
      lat: 88,
      lon: 0,
      level: 'known',
      text: 'Eight storms go around one storm in the middle! A robot named Juno found them, and they are still here.',
      source: 'https://www.jpl.nasa.gov/images/pia24237-all-eight-northern-circumpolar-cyclones-in-2020/',
      clue: {
        text: 'Find a flower made of storms! One is in the middle, and more go all around it.',
        sketch:
          'M38 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M39 16a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M63 26a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M73 50a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M63 74a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M39 84a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M15 74a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M5 50a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M15 26a11 11 0 1 0 22 0a11 11 0 1 0 -22 0',
        // Either end counts, because the other one has a ring of storms too.
        where: [
          { lat: 90, lon: 0, size: 17 },
          { lat: -90, lon: 0, size: 17 },
        ],
      },
      photo: {
        real: 'heat',
        alt: 'The north pole of Jupiter: one dark, round storm in the middle, with eight more around it.',
        credit: 'NASA/JPL-Caltech/SwRI/ASI/INAF/JIRAM',
        page: 'https://science.nasa.gov/photojournal/cyclones-encircle-jupiters-north-pole/',
      },
    },
    {
      id: 'jupiter-big',
      title: 'So big!',
      lat: 28,
      lon: 80,
      level: 'known',
      text: 'If Jupiter was empty inside, 1,000 Earths could fit in it!',
      source: 'https://science.nasa.gov/jupiter/',
      photo: {
        real: 'photo',
        note: 'The dot is a whole moon!',
        alt: 'Giant, striped Jupiter with its moon Ganymede beside it. The moon looks like a tiny dot.',
        credit: 'NASA/JPL/University of Arizona',
        page: 'https://science.nasa.gov/photojournal/ganymede-and-jupiter/',
      },
    },
  ],
  puzzle: {
    kind: 'slingshot',
    levels: ['bend', 'stop', 'orbit'],
    intro: 'Jupiter is so big that it pulls on everything that flies by. That is gravity! Can it bend a probe around the corner?',
    moons: ['europa', 'io', 'ganymede'],
    onward: { ball: '#e6c98f', ring: '#cdb387' },
    reward: SLINGSHOT,
    rewardName: 'Gravity slingshot',
    // The speed comes from Jupiter's own trip around the Sun. Both Voyagers did it: see the source.
    steps: [
      'Fly past Jupiter, close but not too close. Its gravity pulls you in and bends your path.',
      'Jupiter is racing around the Sun, so it throws you on, super fast. That is a gravity slingshot!',
      'Two real robots named Voyager did this. Jupiter threw them all the way to Saturn!',
    ],
    source: 'https://science.nasa.gov/learn/basics-of-space-flight/primer/',
  },
}
