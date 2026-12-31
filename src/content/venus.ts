import type { Place } from './place'

export const venus: Place = {
  id: 'venus',
  name: 'Venus',
  need: 4.2,
  face: -80,
  requires: ['iceFuel'],
  // https://science.nasa.gov/venus/venus-facts/
  welcome: 'Welcome to Venus! It is the hottest planet of all, even hotter than Mercury. But where is the ground? What is hiding under those clouds?',
  facts: [
    {
      id: 'venus-pancakes',
      title: 'Pancake volcanoes',
      lat: -30,
      lon: 11.8,
      level: 'think',
      text: 'Thick, gooey lava may have oozed out of the ground here. It spread out round and flat, just like pancakes!',
      source: 'https://science.nasa.gov/photojournal/venus-alpha-regio',
      clue: {
        text: 'Find a row of giant pancakes! They are round and flat.',
        sketch:
          'M3 40a13 13 0 1 0 26 0a13 13 0 1 0 -26 0M26 58a13 13 0 1 0 26 0a13 13 0 1 0 -26 0M50 42a13 13 0 1 0 26 0a13 13 0 1 0 -26 0M72 60a13 13 0 1 0 26 0a13 13 0 1 0 -26 0',
        where: [{ lat: -30, lon: 11.8, size: 16 }],
      },
      photo: {
        real: 'radar',
        alt: 'A row of round, flat hills on Venus that look like pancakes.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/venus-alpha-regio/',
      },
    },
    {
      id: 'venus-volcano',
      title: 'Maat Mons',
      lat: 0.9,
      lon: -165.5,
      level: 'think',
      text: 'This giant volcano could still erupt today! A spaceship took pictures of it twice, and a hole had grown twice as big.',
      source: 'https://www.jpl.nasa.gov/news/nasas-magellan-data-reveals-volcanic-activity-on-venus/',
      clue: {
        text: 'Find a giant volcano. Bright lava runs down every side of it!',
        sketch: 'M4 84L38 28H62L96 84zM38 28q12 9 24 0M50 34V62M42 34L32 68M58 34L68 68',
        where: [{ lat: 0.9, lon: -165.5, size: 16 }],
      },
      photo: {
        real: 'model',
        note: 'Drawn taller, colors added',
        alt: 'The giant volcano Maat Mons on Venus, with bright lava on the ground in front of it.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/venus-3-d-perspective-view-of-maat-mons-2/',
      },
    },
    {
      id: 'venus-spider',
      title: 'Giant spider',
      lat: 40,
      lon: 18,
      level: 'known',
      text: 'It looks like a giant spider, but it is made of cracks in the ground! Nobody knows for sure what made it.',
      source: 'https://science.nasa.gov/image-article/apod-1998-january-20-arachnoids-on-venus/',
      clue: {
        text: 'Find something that looks like a giant spider! It has a round body and long legs.',
        sketch:
          'M34 50a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M37 41L20 30L14 10M35 47L12 44L3 28M35 54L12 58L4 74M38 60L22 72L16 92M63 41L80 30L86 10M65 47L88 44L97 28M65 54L88 58L96 74M62 60L78 72L84 92',
        where: [{ lat: 40, lon: 18, size: 16 }],
      },
      photo: {
        real: 'radar',
        note: 'Colors added',
        alt: 'Round rings on Venus, with long cracks spreading out from them like the legs of a spider.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/image-article/apod-1998-january-20-arachnoids-on-venus/',
      },
    },
    {
      id: 'venus-metal',
      title: 'Metal mountain',
      lat: 65,
      lon: 6,
      level: 'think',
      // Taller than Mount Everest: https://science.nasa.gov/venus/venus-facts/
      text: 'This mountain is taller than Mount Everest! It is much too hot for snow here. The shiny stuff could be frost made of metal!',
      source: 'https://source.washu.edu/2004/02/heavy-metal-snow-on-venus-is-lead-sulfide/',
      clue: {
        text: 'Find a mountain that looks like it has snow on it. How can that be, on the hottest planet?',
        sketch: 'M3 82L34 26L52 58L66 36L97 82zM22 48L30 54L36 46L44 52M57 50L64 55L70 48L76 52',
        where: [{ lat: 65, lon: 6, size: 16 }],
      },
      photo: {
        real: 'radar',
        alt: 'Part of Maxwell Montes on Venus. The high ground is very bright, as if it had snow on it.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/venus-maxwell-montes-and-cleopatra-crater/',
      },
    },
    {
      id: 'venus-lander',
      title: 'Brave robot',
      lat: -7.5,
      lon: -56.5,
      level: 'known',
      text: 'A robot named Venera 13 landed here long ago. It worked for about two hours in the terrible heat. That is still the record!',
      source: 'https://science.nasa.gov/venus/venus-facts/',
    },
  ],
  world: {
    ground: '#c98a45',
    rock: '#6e4a30',
    layers: ['#c08a4e', '#a06c3c', '#82542f', '#654026'],
    cave: '#24130f',
    sky: 'venus',
    haze: '#d07c2c',
    // People could not survive there.
    explorer: 'robot',
  },
  puzzle: {
    kind: 'balloon',
    // Two balloons flew here in 1985: https://ntrs.nasa.gov/citations/19860046078
    intro: 'Venus is too hot for people, so we send a robot with a balloon! Long ago, two real balloons rode the wind here too. Catch the air in every blue ring!',
    // The wind is about 1 to 3 meters a second near the ground, and about 100 at the tops of the clouds. It blows west
    // at every height: https://ui.adsabs.harvard.edu/abs/2017SSRv..212.1541S/abstract
    winds: [1, 2, 3, 4],
    // About 465 degrees Celsius at the ground, but only 30 to 70 in the clouds: https://science.nasa.gov/venus/venus-facts/
    air: ['#e23c08', '#f08a12', '#f8b024', '#ffd45e'],
    levels: [
      [{ samples: 2, gentle: true }, { samples: 3, storms: 3, ship: true, gentle: true }],
      // Sinking air pushed the real balloons down by up to 2.5 kilometers: https://authors.library.caltech.edu/38066
      [
        { wide: 8, picks: 5, samples: 2, drafts: 2 },
        { wide: 8, picks: 5, samples: 3, drafts: 3 },
        { wide: 8, picks: 4, samples: 2, storms: 3, drafts: 2 },
        { wide: 10, picks: 5, samples: 3, storms: 4, drafts: 2 },
        { samples: 3, storms: 3, drafts: 3, ship: true },
      ],
      // Engineers at NASA planned to drop small probes from a balloon here, but it never flew: https://ntrs.nasa.gov/citations/20000052454
      [
        { wide: 8, picks: 4, samples: 1, robot: true },
        { wide: 8, picks: 4, samples: 2, robot: true },
        { wide: 8, picks: 4, samples: 1, storms: 3, robot: true },
        { wide: 8, picks: 4, samples: 1, drafts: 2, robot: true },
        { wide: 9, picks: 5, samples: 2, storms: 4, robot: true },
        { wide: 10, picks: 5, samples: 2, drafts: 3, robot: true },
        { samples: 2, storms: 3, drafts: 2, robot: true, ship: true },
      ],
    ],
    reward: 'sunShield',
    rewardName: 'Sun shield',
    steps: [
      // Planned, not launched yet: https://science.nasa.gov/mission/davinci/
      'You caught air from high and low! NASA wants to do that too, with a robot named DaVinci.',
      'Phew, it is hot here! So now you have a Sun shield, made of special cloth. It gets super hot in front, but not behind it.',
      'Your balloon stays here to ride the wind. Look for it on the map!',
    ],
    source: 'https://www.jpl.nasa.gov/news/jpls-venus-aerial-robotic-balloon-prototype-aces-test-flights/',
  },
  dig: {
    treasure: { name: 'lava rocks', color: '#ff8a3c', glow: '#b03400', clue: '#ffb27d' },
    twists: ['tough'],
    intro: 'This ground came out of volcanoes, long ago. Let’s drill into it, like real robots did!',
    steps: [
      // https://ui.adsabs.harvard.edu/abs/1983AVest..16..139S/abstract
      'Real robots drilled into Venus, too! They found rocks like the ones that come out of volcanoes on Earth.',
      // It was built to last about half an hour.
      'It is so hot there that a robot named Venera 13 only worked for about two hours. And that was much longer than anybody had hoped!',
    ],
    source: 'https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v13_yg06847.html',
  },
}
