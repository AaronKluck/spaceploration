import { ICE, MOON_BASE, type Place } from './place'

export const callisto: Place = {
  id: 'callisto',
  name: 'Callisto',
  need: 6.9,
  face: 90,
  moonOf: 'jupiter',
  sideTrip: true,
  welcome: 'Welcome to Callisto! It has been hit by more space rocks than any other world. Look at all those craters!',
  facts: [
    {
      id: 'callisto-rings',
      title: 'Valhalla',
      lat: 15,
      lon: -56,
      level: 'known',
      text: 'Something enormous crashed here! From side to side, these rings are almost as wide as the whole United States.',
      source: 'https://science.nasa.gov/photojournal/the-valhalla-multi-ring-structure-on-callisto/',
      clue: {
        text: 'Find a giant target! It is bright in the middle, and has lots of rings around it.',
        sketch:
          'M5 50a45 45 0 1 0 90 0a45 45 0 1 0 -90 0M14 50a36 36 0 1 0 72 0a36 36 0 1 0 -72 0M23 50a27 27 0 1 0 54 0a27 27 0 1 0 -54 0M40 50a10 10 0 1 0 20 0a10 10 0 1 0 -20 0',
        where: [{ lat: 15, lon: -56, size: 18 }],
      },
    },
    {
      id: 'callisto-dome',
      title: 'Doh crater',
      lat: 30,
      lon: -142,
      level: 'think',
      text: 'This crater has a big bump inside! There may have been slushy ice under the ground when it was made.',
      source: 'https://www.jpl.nasa.gov/images/pia01648-impact-craters-on-icy-callisto-doh-crater-and-asgard/',
      clue: {
        text: 'Find a crater with a big, round bump in the middle, like a fried egg.',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M30 50a20 20 0 1 0 40 0a20 20 0 1 0 -40 0M40 44q4 -8 12 -7',
        where: [{ lat: 30, lon: -142, size: 16 }],
      },
    },
    {
      id: 'callisto-chain',
      title: 'Crater chain',
      lat: 66,
      lon: -50,
      level: 'think',
      text: 'A comet may have come too close to Jupiter and broken apart. Then the pieces hit here, one after another!',
      source: 'https://science.nasa.gov/image-article/apod-1995-july-15-the-crater-chain/',
      clue: {
        text: 'Find a row of craters, one after the other, like footprints in the sand.',
        sketch: 'M3 70a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M22 60a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M41 50a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M60 40a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M80 30a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',
        where: [{ lat: 67, lon: -50, size: 16 }],
      },
    },
    {
      id: 'callisto-spikes',
      title: 'Spiky hills',
      lat: -10,
      lon: -146,
      level: 'known',
      // 260 to 330 feet: https://www.jpl.nasa.gov/images/pia03455-callisto-close-up-with-jagged-hills/
      text: 'These hills are made of ice and dark dust. They are as tall as a building with 25 floors!',
      source: 'https://www.jpl.nasa.gov/news/galileos-flyby-reveals-callistos-bizarre-landscape/',
      clue: {
        text: 'Find a bunch of pointy white hills, like the spikes on a dinosaur’s back.',
        sketch: 'M4 84L16 40L28 84M22 70L36 22L50 84M44 64L58 30L70 84M64 70L80 38L96 84M4 84H96',
        where: [{ lat: -10, lon: -146, size: 16 }],
      },
    },
    {
      id: 'callisto-old',
      title: 'The oldest ground',
      lat: -30,
      lon: 80,
      level: 'known',
      text: 'The ground here is about 4 billion years old! No other world has ground as old as this.',
      source: 'https://science.nasa.gov/jupiter/jupiter-moons/callisto/facts/',
    },
  ],
  world: {
    // It pulls at 1.24 meters per second squared, and Earth at 9.81.
    weight: 0.126,
    air: false,
    ground: '#8f867b',
    rock: '#443f3b',
    layers: ['#837b72', '#68615a', '#514c48', '#3f3c3b'],
    cave: '#0f0f1a',
    sky: 'space',
    inSky: { world: 'jupiter', size: 6.1 },
  },
  land: {
    gravity: 1.5,
    intro: 'Callisto is far from Jupiter, so Jupiter looks smaller here. Hold the button to slow down, and land gently!',
    landed: 'You landed on Callisto! Tap the astronaut to jump over all those craters.',
  },
  puzzle: {
    kind: 'dig',
    intro: 'Callisto is made of rock and ice. Dig up the ice, and we can use it to build a base!',
    treasure: ICE,
    twists: ['boom'],
    // The first few miles down are mostly ice: https://www.jpl.nasa.gov/news/galileo-returns-new-insights-into-callisto-and-europa/
    icy: true,
    reward: MOON_BASE,
    rewardName: 'Moon base',
    steps: [
      'Melt the ice. Now you have water!',
      'Zap some of the water to make oxygen to breathe, and rocket fuel.',
      'Scientists at NASA really planned a base like this on Callisto. Nobody has built it yet. Maybe you will!',
    ],
    source: 'https://ntrs.nasa.gov/api/citations/20040010797/downloads/20040010797.pdf',
  },
}
