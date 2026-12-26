import { ICE, WOBBLE_WATCHER, type Place } from './place'

export const mimas: Place = {
  id: 'mimas',
  name: 'Mimas',
  need: 9.75,
  face: -30,
  moonOf: 'saturn',
  sideTrip: true,
  // https://science.nasa.gov/saturn/moons/mimas/
  welcome: 'Welcome to Mimas! It is a little ball of ice with holes all over. One of them is gigantic. Can you find it?',
  facts: [
    {
      id: 'mimas-herschel',
      title: 'The giant crater',
      lat: -1.4,
      lon: -112,
      level: 'known',
      // 3.5 miles, and NASA says the crash "probably came close" to breaking it.
      text: 'Something huge crashed here, and Mimas almost broke apart! The mountain in the middle is over three miles tall.',
      source: 'https://science.nasa.gov/saturn/moons/mimas/',
      clue: {
        text: 'Find one gigantic crater with a mountain in the middle.',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M20 50a30 30 0 1 0 60 0a30 30 0 1 0 -60 0M38 60L50 38L62 60Z',
        where: [{ lat: -1.4, lon: -112, size: 18 }],
      },
    },
    {
      id: 'mimas-cracks',
      title: 'Cracks on the other side',
      lat: 2,
      lon: 66,
      level: 'think',
      text: 'The giant crater is right on the other side! Scientists think that crash could have shaken all of Mimas, and cracked the ice here.',
      source: 'https://en.wikipedia.org/wiki/Mimas',
      clue: {
        text: 'Find long, dark cracks in the ice.',
        sketch: 'M10 20L34 30L44 24L70 40L90 36M8 54L30 58L48 50L66 62L92 58M20 84L42 76L58 84L84 78',
        where: [{ lat: 2, lon: 66, size: 22 }],
      },
    },
    {
      id: 'mimas-chain',
      title: 'Craters in a row',
      lat: -51,
      lon: -158,
      level: 'known',
      text: 'These little craters are lined up like beads! This row is named Tintagil, like a castle in the stories of King Arthur.',
      source: 'https://en.wikipedia.org/wiki/List_of_geological_features_on_Mimas',
      clue: {
        text: 'Find little craters in a row, like beads on a string.',
        sketch: 'M4 62a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M23 54a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M42 48a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M61 44a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M80 42a8 8 0 1 0 16 0a8 8 0 1 0 -16 0',
        where: [{ lat: -51, lon: -158, size: 18 }],
      },
    },
    {
      id: 'mimas-pair',
      title: 'Gwynevere and Launcelot',
      lat: -14,
      lon: 34,
      level: 'known',
      text: 'These two craters are named Gwynevere and Launcelot! They are a queen and a knight in the stories of King Arthur.',
      // Where they are: https://it.wikipedia.org/wiki/Crateri_di_Mimas
      source: 'https://en.wikipedia.org/wiki/Herschel_(Mimantean_crater)',
      clue: {
        text: 'Find two craters that touch, like a number eight.',
        sketch: 'M20 64a30 30 0 1 0 60 0a30 30 0 1 0 -60 0M34 22a18 18 0 1 0 36 0a18 18 0 1 0 -36 0',
        where: [{ lat: -14, lon: 34, size: 16 }],
      },
    },
    {
      id: 'mimas-pacman',
      title: 'A hungry shape',
      lat: 28,
      lon: -78,
      level: 'known',
      text: 'A robot took a picture of the heat on Mimas, and it looks just like Pac-Man! The giant crater is the dot in its mouth.',
      source: 'https://www.jpl.nasa.gov/news/1980s-video-icon-glows-on-saturn-moon/',
    },
    {
      id: 'mimas-gap',
      title: 'Gap maker',
      lat: 20,
      lon: 10,
      level: 'think',
      text: 'Saturn’s rings have a big, dark gap. Scientists think Mimas could be the reason! Its gravity keeps tugging bits of ice out of there.',
      source: 'https://science.nasa.gov/resource/the-great-divide/',
    },
  ],
  world: {
    // It pulls at 0.064 meters per second squared, and Earth at 9.81.
    weight: 0.0065,
    air: false,
    ground: '#cfd3da',
    rock: '#858c9a',
    layers: ['#dde1e7', '#b9c0cb', '#959eae', '#727c8f'],
    cave: '#121826',
    sky: 'space',
    // Really even wider, because it is so close. This is as big as it fits.
    inSky: { world: 'saturn', size: 30 },
  },
  land: {
    gravity: 0.9,
    intro: 'Wow, Saturn looks huge! None of its other big moons is this close. Hold the button to slow down, and land gently!',
    landed: 'You landed on Mimas! You only weigh as much as a small apple here. Tap the astronaut to jump!',
  },
  puzzle: {
    kind: 'dig',
    intro: 'Mimas is made almost all of ice. Dig some up! Is there something hiding underneath?',
    treasure: ICE,
    twists: ['tough'],
    icy: true,
    reward: WOBBLE_WATCHER,
    rewardName: 'Wobble watcher',
    steps: [
      'You dug up ice! But what is under it? Nobody can dig that deep.',
      'So scientists looked at lots of pictures, and saw Mimas wobble. It wobbles twice as much as they thought it would!',
      'Water sloshing around inside could do that. There might be a whole hidden ocean in there!',
    ],
    source: 'https://eos.org/articles/thats-no-moon-its-an-ocean-world',
  },
}
