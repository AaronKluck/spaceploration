import { ICE, type Place } from './place'

export const mars: Place = {
  id: 'mars',
  name: 'Mars',
  need: 4.4,
  face: -95,
  requires: ['iceFuel'],
  // https://science.nasa.gov/mars/facts/
  welcome: 'Welcome to Mars, the red planet! It looks red because its dirt is rusty!',
  facts: [
    {
      id: 'mars-olympus',
      title: 'Olympus Mons',
      lat: 19,
      lon: -134,
      level: 'known',
      text: 'This is the biggest volcano of all the planets. It makes Mount Everest look small!',
      source: 'https://science.nasa.gov/mars/facts/',
      clue: {
        text: 'Mars has giant volcanoes with holes on top. Take a picture of the biggest one!',
        sketch: 'M4 82L36 30H64L96 82zM36 30q14 10 28 0',
        where: [{ lat: 19, lon: -134, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Olympus Mons on Mars from above: a huge round volcano with a hole on top and a cliff all around it.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/color-mosaic-of-olympus-mons/',
      },
    },
    {
      id: 'mars-canyon',
      title: 'Mariner Valley',
      lat: -10,
      lon: -68,
      level: 'known',
      text: 'The Mariner Valley is a giant canyon. It would stretch from California all the way to New York!',
      source: 'https://science.nasa.gov/mars/facts/',
      clue: {
        text: 'Find a long, deep canyon. It looks like a giant crack!',
        sketch: 'M4 40Q26 30 44 44T96 46M4 54Q26 48 44 60T96 60',
        where: [
          { lat: -8, lon: -84, size: 12 },
          { lat: -10, lon: -68, size: 13 },
          { lat: -12, lon: -50, size: 12 },
        ],
      },
      photo: {
        real: 'photos',
        note: 'Colors made stronger',
        alt: 'The Mariner Valley on Mars: a very long canyon, like a crack across the orange ground.',
        credit: 'NASA/JPL/USGS',
        page: 'https://science.nasa.gov/photojournal/valles-marineris/',
      },
    },
    {
      id: 'mars-ice',
      title: 'Frozen air',
      lat: -80,
      lon: 15,
      level: 'known',
      text: 'It gets so cold here that some of the air freezes! It turns into dry ice.',
      source: 'https://www.jpl.nasa.gov/images/pia21216-the-coolest-landscape-on-mars-or-earth/',
      clue: {
        text: 'Find white ice! Mars has some at each end, like two little hats.',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M23 18q9 9 18 3t18 2t18 -5M23 82q9 -9 18 -3t18 -2t18 5',
        // Either end counts, because he may have turned Mars upside down.
        where: [
          { lat: 86, lon: 15, size: 17 },
          { lat: -86, lon: 15, size: 17 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'The south pole of Mars: a swirl of bright white ice on brown ground.',
        credit: 'NASA/JPL/MSSS',
        page: 'https://science.nasa.gov/photojournal/south-polar-cap-summer-2000/',
      },
    },
    {
      id: 'mars-rover',
      title: 'Perseverance rover',
      lat: 18.4,
      lon: 77.6,
      level: 'known',
      text: 'Long ago, a river ran into this crater and made a lake! A robot named Perseverance came here to look for signs of tiny living things.',
      source: 'https://www.jpl.nasa.gov/news/nasas-perseverance-rover-deciphers-ancient-history-of-martian-lake/',
      clue: {
        text: 'Find a dry river that runs into a crater. A real robot landed there!',
        sketch: 'M4 34q12 -16 22 0t22 6M46 58a24 24 0 1 0 48 0a24 24 0 1 0 -48 0M49 44L64 48M49 44L58 60',
        where: [{ lat: 18.4, lon: 76, size: 16 }],
      },
      photo: {
        real: 'photos',
        note: 'Colors show different rocks',
        alt: 'Jezero crater on Mars: a dry river runs in from the left and spreads out like a fan.',
        credit: 'NASA/JPL-Caltech/MSSS/JHU-APL',
        page: 'https://science.nasa.gov/photojournal/jezero-crater-mars-2020s-landing-site/',
      },
    },
    {
      id: 'mars-ocean',
      title: 'Missing ocean',
      lat: 48,
      lon: -30,
      level: 'think',
      text: 'There could have been a big ocean here, long, long ago. Now it is all dry.',
      source:
        'https://www.nasa.gov/news-release/nasa-research-suggests-mars-once-had-more-water-than-earths-arctic-ocean/',
      photo: {
        real: 'photo',
        note: 'Another dry plain on Mars',
        alt: 'A dry plain on Mars, covered in red rocks all the way to the horizon, with parts of the Viking 2 robot in front.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/viking-2-image-of-mars-utopian-plain/',
      },
    },
  ],
  world: {
    ground: '#db7040',
    rock: '#a04a30',
    layers: ['#e27a45', '#cf6238', '#b95030', '#9c3f26'],
    cave: '#2c1024',
    sky: 'mars',
    haze: '#e3b48c',
  },
  puzzle: {
    kind: 'rover',
    // It hit on December 24, 2021: https://www.jpl.nasa.gov/news/nasas-insight-lander-detects-stunning-meteoroid-impact-on-mars/
    intro: 'A big space rock hit Mars, and chunks of ice flew out! Send a rover to get some.',
    treasure: ICE,
    levels: [
      ['rocks', 'sand', 'hills'],
      ['sun', 'sunLater', 'twoSuns', 'sunClimb', 'sunHills'],
      ['ledge', 'ledgeWay', 'ledgeHills', 'ledgeSun', 'ledgeSuns', 'ledgeTop', 'ledgeAll'],
    ],
    reward: 'marsFuel',
    rewardName: 'Mars fuel tank',
    steps: [
      'Your rover brought ice! Melt it to make water.',
      'Mix it with gas from the Mars air.',
      'Now you have methane! You can make fuel for the trip home, right here on Mars.',
    ],
    source: 'https://www.nasa.gov/directorates/stmd/space-tech-research-grants/producing-methane-and-oxygen-on-mars-using-proton-conducting-ceramics/',
  },
  dig: {
    treasure: { name: 'opals', color: '#ffc4dd', glow: '#c2487e', clue: '#ffd3e6' },
    twists: ['sand'],
    intro: 'There are opals in the ground here! But watch out, there is loose sand, too.',
    steps: [
      'You found opals! A real rover named Curiosity found opal on Mars too, in cracks in the ground.',
      'Opal has water in it! So long ago, there was water down there, under all that dry ground.',
    ],
    source: 'https://news.asu.edu/20221219-nasas-curiosity-rover-discovers-waterrich-fracture-halos-gale-crater',
  },
}
