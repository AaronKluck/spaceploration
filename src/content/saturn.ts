import { NUCLEAR_BATTERY, SLINGSHOT, type Sight } from './place'

/** All gas and clouds, with rings that reach far out. The storms and the hexagon are painted in src/world/saturn/saturn.ts. */
export const saturn: Sight = {
  id: 'saturn',
  name: 'Saturn',
  // With a swing around Jupiter. No rocket from Jupiter's tray gets this far.
  need: 9.75,
  face: 20,
  // High enough to see that the rings go all the way around.
  requires: [SLINGSHOT],
  // Only a hundredth of the light that Earth gets: https://science.nasa.gov/missions/cassini/the-moon-with-the-plume/
  sun: 'dim',
  // https://science.nasa.gov/saturn/facts/
  welcome: 'Welcome to Saturn! Look at those rings! They are made of countless pieces of ice. Some are tiny like dust, and some are as big as a house!',
  facts: [
    {
      id: 'saturn-hexagon',
      title: 'The hexagon',
      lat: 77,
      lon: 15,
      level: 'known',
      text: 'The wind here blows in a shape with six sides! It is a hexagon, and it is wider than two Earths. Nobody knows for sure why it keeps its shape.',
      source: 'https://www.jpl.nasa.gov/news/saturns-mysterious-hexagon-emerges-from-winter-darkness/',
      clue: {
        text: 'Find a giant shape with six sides, like a honeycomb!',
        sketch: 'M50 6L88 28V72L50 94L12 72V28zM50 22L74 36V64L50 78L26 64V36zM42 50a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',
        where: [{ lat: 90, lon: 0, size: 18 }],
      },
      photo: {
        real: 'photos',
        note: 'Not its real colors',
        alt: 'The north pole of Saturn from above: a giant blue shape with six sides, and a small dark eye in the middle.',
        credit: 'NASA/JPL-Caltech/SSI/Hampton University',
        page: 'https://science.nasa.gov/photojournal/in-full-view-saturns-streaming-hexagon/',
      },
    },
    {
      id: 'saturn-white-storm',
      title: 'Giant white storm',
      lat: 36,
      lon: -96,
      level: 'known',
      text: 'A storm like this one grew so long that it went all the way around Saturn! It had more than ten flashes of lightning every second.',
      source: 'https://www.jpl.nasa.gov/news/cassini-captures-images-and-sounds-of-saturn-storm',
      clue: {
        text: 'Find a giant white storm with a long, long tail.',
        sketch: 'M4 50a20 16 0 1 0 40 0a20 16 0 1 0 -40 0M42 40q12 -10 22 0t20 0t12 2M44 52q12 -8 22 0t18 0t12 0M40 62q12 -8 20 0t16 -2',
        where: [
          { lat: 36, lon: -98, size: 17 },
          { lat: 36, lon: -76, size: 16 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'Saturn with a giant white storm that drags a long, bumpy tail around the planet.',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/catching-its-tail/',
      },
    },
    {
      id: 'saturn-eye',
      title: 'The eye',
      lat: -88,
      lon: 40,
      level: 'known',
      text: 'This storm has an eye in the middle, just like a hurricane on Earth! But it is wide enough to cover most of our planet.',
      // About 8,000 kilometers across, and Earth is about 12,700.
      source: 'https://www.jpl.nasa.gov/images/pia08332-looking-saturn-in-the-eye/',
      clue: {
        text: 'Find a round storm with a dark eye. It looks right back at you!',
        sketch: 'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M22 50a28 28 0 1 0 56 0a28 28 0 1 0 -56 0M39 50a11 11 0 1 0 22 0a11 11 0 1 0 -22 0M45 50h10M50 45v10',
        where: [{ lat: -90, lon: 0, size: 18 }],
      },
      photo: {
        real: 'photo',
        alt: 'A round storm on Saturn from above, with rings of clouds around a big dark eye.',
        credit: 'NASA/JPL/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/looking-saturn-in-the-eye/',
      },
    },
    {
      id: 'saturn-dragon',
      title: 'Dragon Storm',
      lat: -36,
      lon: 60,
      level: 'think',
      text: 'This is the Dragon Storm! A robot heard crackling radio noise from it. That could be lightning, in a giant thunderstorm!',
      source: 'https://www.jpl.nasa.gov/images/pia06197-the-dragon-storm/',
      clue: {
        text: 'Find an orange storm with arms. It looks a bit like a dragon!',
        sketch: 'M28 52q4 -16 24 -14q22 0 22 14q-4 14 -24 12q-20 0 -22 -12M32 42Q18 24 6 30Q14 38 24 48M66 40Q74 18 90 16Q86 32 74 44M72 60Q88 66 94 82Q78 80 64 64',
        where: [{ lat: -36, lon: 60, size: 17 }],
      },
      photo: {
        real: 'photo',
        note: 'Not its real colors',
        alt: 'An orange storm with curly arms in the clouds of Saturn.',
        credit: 'NASA/JPL/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/the-dragon-storm/',
      },
    },
    {
      id: 'saturn-rings',
      title: 'Thin rings',
      lat: 0,
      lon: 20,
      out: 1.74,
      level: 'known',
      text: 'The rings are super wide, but most of the way they are only as thick as a house is tall!',
      // About 10 meters thick.
      source: 'https://science.nasa.gov/saturn/facts/',
      photo: {
        real: 'photo',
        note: 'The rings are the thin line',
        alt: 'The rings of Saturn from the side: only a thin line behind a round, gray moon.',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/dione-on-the-edge/',
      },
    },
    {
      id: 'saturn-gap',
      title: 'The big gap',
      lat: 0,
      lon: 100,
      out: 1.99,
      level: 'known',
      text: 'This dark gap in the rings is almost as wide as the planet Mercury! One of Saturn’s moons keeps tugging the ice out of it.',
      source: 'https://science.nasa.gov/resource/the-great-divide/',
      photo: {
        real: 'photo',
        alt: 'The rings of Saturn close up, with wide dark gaps between the bright ones.',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/the-great-divide/',
      },
    },
    {
      id: 'saturn-light',
      title: 'Lighter than water',
      lat: 8,
      lon: -20,
      level: 'known',
      text: 'Saturn is huge, but it is really light for its size. It is the only planet that is lighter than water!',
      source: 'https://science.nasa.gov/saturn/facts/',
      photo: {
        real: 'photos',
        alt: 'The whole planet Saturn with its wide, flat rings.',
        credit: 'NASA/JPL/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/saturn-four-years-on/',
      },
    },
  ],
  puzzle: {
    kind: 'rings',
    // They really do: https://science.nasa.gov/missions/cassini/cassini-cat-scan-maps-clumps-in-saturns-rings/
    intro: 'Pieces of ice bump into each other in the rings all the time. These ones are in our way! Can you break them all with just a few snowballs?',
    levels: [
      [
        { throws: 1, chunks: 5, solid: 2, crossing: true },
        { throws: 1, chunks: 6, solid: 2 },
        { throws: 1, chunks: 8, solid: 4 },
        { throws: 2, chunks: 7, solid: 3, bigFirst: true },
      ],
      [
        { throws: 2, chunks: 7, solid: 4, moons: 1 },
        { throws: 2, chunks: 8, solid: 4, moons: 1 },
        { throws: 2, chunks: 7, solid: 4, moons: 2 },
        { throws: 2, chunks: 8, solid: 4, moons: 2 },
        { throws: 2, chunks: 9, solid: 5, moons: 2 },
      ],
      [
        { throws: 2, chunks: 6, solid: 2, turning: true },
        { throws: 2, chunks: 7, solid: 3, turning: true },
        { throws: 2, chunks: 8, solid: 4, turning: true },
        { throws: 2, chunks: 7, solid: 3, moons: 1, turning: true },
        { throws: 2, chunks: 8, solid: 4, moons: 1, turning: true },
        { throws: 2, chunks: 9, solid: 5, moons: 2, turning: true },
        { throws: 3, chunks: 8, solid: 5, moons: 1, turning: true },
      ],
    ],
    reward: NUCLEAR_BATTERY,
    rewardName: 'Nuclear battery',
    steps: [
      // https://science.nasa.gov/mission/cassini-huygens/
      'You made it through! A real robot named Cassini flew between Saturn and its rings, 22 times.',
      'But the Sun is so far away here! Its light is almost a hundred times weaker than at home.',
      // The stuff is plutonium oxide, a ceramic.
      'So Cassini had nuclear batteries. The stuff inside stays warm for years and years, and the heat turns into electricity.',
      'It does not push the rocket. But now our ion engine can run even in the dark!',
    ],
    source: 'https://science.nasa.gov/mission/cassini/radioisotope-thermoelectric-generator',
  },
}
