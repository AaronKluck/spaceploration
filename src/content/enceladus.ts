import { ICE, JET_CATCHER, type Place } from './place'

export const enceladus: Place = {
  id: 'enceladus',
  name: 'Enceladus',
  need: 9.75,
  face: 40,
  moonOf: 'saturn',
  sideTrip: true,
  // https://science.nasa.gov/saturn/moons/enceladus/
  welcome: 'Welcome to Enceladus! It is a tiny moon, and the whitest world in the solar system. And look, something is spraying out of it!',
  facts: [
    {
      id: 'enceladus-stripes',
      title: 'Tiger stripes',
      lat: -88,
      lon: 0,
      level: 'known',
      text: 'These cracks are called tiger stripes! Water sprays out of them, way up into space, and freezes into tiny bits of ice.',
      source: 'https://science.nasa.gov/photojournal/bursting-at-the-seams-the-geyser-basin-of-enceladus',
      clue: {
        text: 'Find four blue stripes, side by side, like the stripes on a tiger.',
        sketch: 'M20 26q-6 24 0 48M40 10q-7 40 0 80M60 10q-7 40 0 80M80 26q-6 24 0 48',
        where: [{ lat: -90, lon: 0, size: 18 }],
      },
    },
    {
      id: 'enceladus-snowman',
      title: 'The snowman',
      lat: 49,
      lon: 160,
      level: 'known',
      text: 'These three craters look like a snowman! They are named after people in the stories of the Arabian Nights.',
      source: 'https://science.nasa.gov/resource/enceladus-north-pole-montage',
      clue: {
        text: 'Find a snowman! He is made of three round craters.',
        sketch: 'M28 72a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M34 36a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M40 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
        where: [{ lat: 49, lon: 160, size: 16 }],
      },
    },
    {
      id: 'enceladus-pair',
      title: 'Ali Baba and Aladdin',
      lat: 57,
      lon: -24,
      level: 'known',
      text: 'These two craters are named Ali Baba and Aladdin! They are some of the biggest ones on this little moon.',
      source: 'https://en.wikipedia.org/wiki/Ali_Baba_(crater)',
      clue: {
        text: 'Find two big craters that touch, like a pair of glasses.',
        sketch: 'M6 50a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M50 50a22 22 0 1 0 44 0a22 22 0 1 0 -44 0',
        where: [{ lat: 57, lon: -24, size: 16 }],
      },
    },
    {
      id: 'enceladus-canyon',
      title: 'Deep canyons',
      lat: -20,
      lon: 76,
      level: 'known',
      text: 'The ice pulled apart here and made canyons. This one is half a mile deep!',
      // One kilometer.
      source: 'https://www.jpl.nasa.gov/images/pia08353-enceladus-trailing-hemisphere/',
      clue: {
        text: 'Find a long, blue canyon, where the ice pulled apart.',
        sketch: 'M34 4Q46 26 36 48T42 96M56 4Q66 26 56 48T62 96M36 26h22M36 72h20',
        where: [
          { lat: -22, lon: 76, size: 16 },
          { lat: 0, lon: 79, size: 16 },
          { lat: -8, lon: 102, size: 16 },
          { lat: -14, lon: -70, size: 16 },
          { lat: 12, lon: -65, size: 16 },
          { lat: -4, lon: -94, size: 16 },
        ],
      },
    },
    {
      id: 'enceladus-ocean',
      title: 'A salty ocean',
      lat: -40,
      lon: 20,
      level: 'known',
      text: 'There is a whole ocean of salty water under the ice! A robot named Cassini flew right through the spray to find out.',
      source: 'https://science.nasa.gov/mission/cassini/science/enceladus/',
    },
    {
      id: 'enceladus-ring',
      title: 'It makes a ring!',
      lat: 10,
      lon: 20,
      level: 'known',
      text: 'Some of the spray falls down as snow. The rest flies away, and makes a whole ring around Saturn!',
      source: 'https://science.nasa.gov/mission/cassini/science/enceladus/',
    },
  ],
  world: {
    // It pulls at 0.113 meters per second squared, and Earth at 9.81.
    weight: 0.0115,
    air: false,
    ground: '#f2f9fd',
    rock: '#86b9d2',
    layers: ['#f7fcff', '#cfe8f4', '#9fcbe0', '#6da6c4'],
    cave: '#0c1d33',
    sky: 'space',
    // Really about 55 times as wide as our Moon looks to us, and the rings are edge-on from here. A bit smaller, so that it fits.
    inSky: { world: 'saturn', size: 24 },
  },
  land: {
    gravity: 0.9,
    intro: 'There is Saturn! From here, its rings look as thin as a line. Hold the button to slow down, and land gently!',
    landed: 'You landed on Enceladus! You hardly weigh anything here. Tap the astronaut to jump super high!',
  },
  puzzle: {
    kind: 'dig',
    // Some of the spray falls back down: https://science.nasa.gov/missions/cassini/how-a-celestial-snowblower-runs-a-ring-around-saturn
    intro: 'The spray from the ocean falls down here as snow. Dig up some salty ice! But look out for blocks that spray.',
    treasure: { ...ICE, name: 'salty ice' },
    // Really: more than a hundred jets of water vapor and ice come out of the ground.
    twists: ['tough', 'gas'],
    icy: true,
    reward: JET_CATCHER,
    rewardName: 'Spray catcher',
    steps: [
      'Melt it, and you have real water from a hidden ocean!',
      'Cassini flew through the spray, and found almost everything that life needs.',
      'It could not check if anything is alive in there. Nobody knows yet!',
      'Scientists dream of a new robot that catches the spray and looks for life. So far, it is only an idea.',
    ],
    source: 'https://science.nasa.gov/missions/cassini/nasa-missions-provide-new-insights-into-ocean-worlds-in-our-solar-system/',
  },
}
