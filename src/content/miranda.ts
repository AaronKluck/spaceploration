import { ICE, JET_PACK, type Place } from './place'

export const miranda: Place = {
  id: 'miranda',
  name: 'Miranda',
  // Close to Uranus, so the same rocket gets there.
  need: 7,
  face: 45,
  moonOf: 'uranus',
  welcome: 'Welcome to Miranda! This little moon of Uranus looks like a patchwork blanket. Look at all the different pieces!',
  facts: [
    {
      id: 'miranda-cliff',
      title: 'Verona Rupes',
      lat: -18,
      lon: -11,
      level: 'known',
      // https://science.nasa.gov/uranus/moons/miranda/
      text: 'This cliff is super tall! If you dropped a rock from the top, it would fall for ten whole minutes!',
      source: 'https://science.nasa.gov/uranus/moons/miranda/',
      clue: {
        text: 'Find a giant, shiny cliff. It looks like something cut the ground with a knife!',
        sketch: 'M6 24L34 20L50 26L94 16M6 24L10 74L36 80L52 72L94 84V16M24 24L28 72M44 28L42 72M62 26L66 72M80 22L82 78',
        where: [{ lat: -19, lon: -12, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'A tall, bright cliff that cuts through the bumpy ground of Miranda.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/miranda-high-resolution-of-large-fault/',
      },
    },
    {
      id: 'miranda-tracks',
      title: 'Giant race tracks',
      lat: -27,
      lon: 74,
      level: 'think',
      text: 'Nobody knows for sure how these stripes got here! Warm, slushy ice may have pushed up from inside.',
      source: 'https://science.nasa.gov/uranus/moons/miranda/',
      clue: {
        text: 'Find stripes that go around and around, like a giant race track.',
        sketch:
          'M28 8H72Q92 8 92 28V72Q92 92 72 92H28Q8 92 8 72V28Q8 8 28 8zM34 22H66Q78 22 78 34V66Q78 78 66 78H34Q22 78 22 66V34Q22 22 34 22zM42 38H58Q62 38 62 42V58Q62 62 58 62H42Q38 62 38 58V42Q38 38 42 38z',
        where: [
          { lat: -29, lon: 74, size: 19 },
          { lat: -25, lon: -103, size: 19 },
        ],
      },
      photo: {
        real: 'photos',
        alt: 'Stripes on Miranda that bend around a corner, like a giant race track.',
        credit: 'NASA/JPL/USGS',
        page: 'https://science.nasa.gov/photojournal/south-polar-view-of-miranda/',
      },
    },
    {
      id: 'miranda-check',
      title: 'Inverness',
      lat: -67,
      lon: -34,
      level: 'known',
      text: 'This patch is called Inverness. Its bright stripes bend at a sharp corner, so they make a check mark!',
      source: 'https://en.wikipedia.org/wiki/Miranda_(moon)',
      clue: {
        text: 'Find a giant, white check mark on the ground. Good job, Miranda!',
        sketch: 'M8 52L24 38L42 58L78 10L94 22L44 88z',
        where: [{ lat: -67, lon: -34, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Bright stripes on Miranda that bend at a sharp corner, like a check mark.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/miranda-high-resolution-mosaic/',
      },
    },
    {
      id: 'miranda-dark',
      title: 'The mystery half',
      lat: 42,
      lon: 20,
      level: 'known',
      // Only Voyager 2 has been here, in 1986, and only the south half was in sunlight.
      text: 'Nobody has ever seen this half! Only one robot flew by, and it was dark here. What do you think is there?',
      source: 'https://en.wikipedia.org/wiki/Miranda_(moon)',
      clue: {
        text: 'Find the half of Miranda that nobody has ever seen. It looks like an empty map!',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M9 56Q20 48 30 56T52 54T74 58T91 54M50 8V52M30 13Q24 32 26 53M70 13Q76 32 74 56M13 32Q50 42 87 32M22 18Q50 26 78 18',
        where: [{ lat: 90, lon: 0, size: 52 }],
      },
    },
    {
      id: 'miranda-small',
      title: 'A tiny moon',
      lat: -44,
      lon: 128,
      level: 'known',
      // A jump of half a meter on Earth takes about 80 seconds here.
      text: 'Miranda is so small that it hardly pulls on you. One big jump would last more than a minute!',
      source: 'https://en.wikipedia.org/wiki/Miranda_(moon)',
      photo: {
        real: 'photos',
        alt: 'The whole little moon Miranda, covered with stripes, cliffs and craters.',
        credit: 'NASA/JPL-Caltech',
        page: 'https://science.nasa.gov/photojournal/mirandas-icy-face/',
      },
    },
  ],
  world: {
    // It pulls at 0.074 meters per second squared, and Earth at 9.81.
    weight: 0.0075,
    air: false,
    ground: '#c3c7cd',
    rock: '#5c616b',
    layers: ['#cfd3d9', '#aab0ba', '#858b97', '#636976'],
    cave: '#10131c',
    sky: 'space',
    inSky: { world: 'uranus', size: 32 },
  },
  land: {
    gravity: 1.1,
    intro: 'Wow, look how big Uranus is from here! Miranda hardly pulls on us at all. Hold the button to slow down, and land gently!',
    landed: 'You landed on Miranda! Tap the astronaut to jump. Whee, up you go!',
  },
  puzzle: {
    kind: 'dig',
    intro: 'Miranda is made of ice and rock. Dig up some ice, and we can make a jet pack!',
    treasure: ICE,
    twists: ['boom'],
    icy: true,
    reward: JET_PACK,
    rewardName: 'Jet pack',
    steps: [
      'Heat up the ice until it turns into steam. Now squirt the steam out of a little hole!',
      'The steam shoots one way, and you zoom the other way!',
      'Real astronauts have flown in space with jet packs! Theirs squirted out a gas named nitrogen.',
    ],
    source: 'https://en.wikipedia.org/wiki/Manned_Maneuvering_Unit',
  },
}
