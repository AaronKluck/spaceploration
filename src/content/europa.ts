import { ICE, MELT_PROBE, type Place } from './place'

export const europa: Place = {
  id: 'europa',
  name: 'Europa',
  // Close to Jupiter, so the same rocket gets there.
  need: 6.9,
  face: 5,
  moonOf: 'jupiter',
  welcome: 'Welcome to Europa! It is one of Jupiter’s moons, and it is covered in ice. Look at all those lines!',
  facts: [
    {
      id: 'europa-salt',
      title: 'Yellow salt',
      lat: -10,
      lon: -75,
      level: 'known',
      text: 'There is salt here, like the salt in your kitchen! Strong rays in space turned it yellow.',
      source: 'https://www.jpl.nasa.gov/news/table-salt-compound-spotted-on-europa/',
      clue: {
        text: 'Find a big yellow patch on the ice. What could it be?',
        sketch:
          'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M30 40q10 -14 24 -8q18 0 18 16q4 20 -16 20q-22 6 -26 -10q-6 -8 0 -18M42 44h1M56 42h1M48 54h1M62 52h1M54 62h1M40 58h1',
        where: [{ lat: -10, lon: -75, size: 17 }],
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'Europa, white and icy, with a big yellow patch on one side.',
        credit: 'NASA/JPL/University of Arizona',
        page: 'https://science.nasa.gov/photojournal/pj-europa-global-views-in-natural-and-enhanced-colors/',
      },
    },
    {
      id: 'europa-puzzle',
      title: 'Broken ice',
      lat: 10,
      lon: 87,
      level: 'known',
      text: 'The ice broke into big pieces here! They slid around and turned, and then it all froze again.',
      source: 'https://science.nasa.gov/photojournal/pj-a-closer-look-at-chaos-on-europa/',
      clue: {
        text: 'Find a place where the ice broke into pieces, like a giant puzzle.',
        sketch: 'M10 14L44 8L48 36L16 44zM54 10L90 18L84 44L56 38zM8 52L36 48L44 74L14 88zM46 46L72 50L70 78L50 72zM80 52L94 56L90 86L76 82zM24 92L46 80L66 86L60 96z',
        where: [{ lat: 10, lon: 87, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Broken ice on Europa. The pieces have moved around, like a puzzle that is not finished.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/pj-a-closer-look-at-chaos-on-europa/',
      },
    },
    {
      id: 'europa-curves',
      title: 'Bouncing cracks',
      lat: -56,
      lon: 175,
      level: 'think',
      text: 'Jupiter pulls on Europa really hard. That could be what made these curvy lines in the ice!',
      source: 'https://science.nasa.gov/missions/europa-clipper/cracks-and-ridges-on-europa',
      clue: {
        text: 'Find lines made of lots of curves, like the path of a bouncing ball.',
        sketch: 'M4 46Q19 8 34 46Q49 8 64 46Q79 8 96 46M4 84Q19 46 34 84Q49 46 64 84Q79 46 96 84',
        where: [
          { lat: -55, lon: 142, size: 13 },
          { lat: -58, lon: 175, size: 16 },
          { lat: -55, lon: -152, size: 13 },
        ],
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'Cracks in the ice of Europa. One is made of curves that meet in a point.',
        credit: 'NASA/JPL-Caltech',
        page: 'https://science.nasa.gov/photojournal/pj-cracks-and-ridges-on-europa/',
      },
    },
    {
      id: 'europa-rings',
      title: 'Tyre',
      lat: 34,
      lon: -144,
      level: 'think',
      text: 'Something big crashed here, and made rings in the ice. There may have been water hiding right under it!',
      source: 'https://science.nasa.gov/science-research/the-tyre-multi-ring-structure-on-europa/',
      clue: {
        text: 'Find rings inside of rings, like when you drop a stone in a puddle.',
        sketch:
          'M5 50a45 45 0 1 0 90 0a45 45 0 1 0 -90 0M17 50a33 33 0 1 0 66 0a33 33 0 1 0 -66 0M28 50a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M39 50a11 11 0 1 0 22 0a11 11 0 1 0 -22 0',
        where: [{ lat: 34, lon: -144, size: 16 }],
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'Tyre on Europa: a dark, round patch made of rings inside of rings.',
        credit: 'NASA/JPL/University of Arizona',
        page: 'https://science.nasa.gov/photojournal/pj-ancient-impact-basin-on-europa/',
      },
    },
    {
      id: 'europa-life',
      title: 'A hidden ocean?',
      lat: 42,
      lon: -20,
      level: 'think',
      text: 'There could be an ocean under all this ice, with more water than all the oceans on Earth. Maybe something is alive in there!',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/',
    },
  ],
  world: {
    // It pulls at 1.31 meters per second squared, and Earth at 9.81.
    weight: 0.134,
    air: false,
    ground: '#d6eefc',
    rock: '#6a9fc4',
    layers: ['#dcf0fa', '#b3d6ea', '#88b6d4', '#5f93b8'],
    cave: '#0d1a30',
    sky: 'space',
    // Really about 24 times as wide as our Moon looks to us.
    inSky: { world: 'jupiter', size: 17 },
  },
  land: {
    gravity: 1.5,
    intro: 'Look, there is Jupiter! Europa is all ice. Hold the button to slow down, and land gently!',
    landed: 'You landed on Europa! See how big Jupiter is? Tap the astronaut to jump.',
  },
  puzzle: {
    kind: 'dig',
    // Frozen as hard as rock: https://spaceplace.nasa.gov/europa/en/
    // Rays only change the top of the ice: https://www.jpl.nasa.gov/news/radiation-maps-of-jupiters-moon-europa-key-to-future-missions/
    intro: 'The ice here is frozen as hard as rock! Strong rays hit the top of it, so dig down to find clean ice.',
    treasure: { ...ICE, name: 'clean ice' },
    // No gas: in 2026, the scientists who saw signs of water shooting out of Europa said they are not so sure anymore.
    // https://phys.org/news/2026-05-reconsider-europa-vapor-plumes.html
    twists: ['tough', 'boom'],
    icy: true,
    reward: MELT_PROBE,
    rewardName: 'Ice-melting robot',
    steps: [
      'Melt the ice, and look really closely. Could something tiny live in here? Nobody knows yet!',
      'The ice is miles thick, and there could be an ocean under it!',
      'Scientists have an idea: a hot robot that melts its way down, with tiny swimming robots inside.',
      'It is only an idea so far. But in this game, it can help you dig wherever the ground is icy!',
    ],
    source: 'https://www.jpl.nasa.gov/news/swarm-of-tiny-swimming-robots-could-look-for-life-on-distant-worlds',
  },
}
