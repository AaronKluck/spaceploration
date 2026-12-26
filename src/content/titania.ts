import { QUAKE_LISTENER, type Place } from './place'

export const titania: Place = {
  id: 'titania',
  name: 'Titania',
  need: 7,
  face: 100,
  moonOf: 'uranus',
  sideTrip: true,
  welcome: 'Welcome to Titania, the biggest moon of Uranus! It is named after a fairy queen. Look at that giant canyon!',
  facts: [
    {
      id: 'titania-messina',
      title: 'Messina Chasma',
      lat: -30,
      lon: -27,
      level: 'known',
      // Almost 1,000 miles; the Grand Canyon is 277: https://science.nasa.gov/uranus/moons/titania/
      text: 'This canyon is more than three times as long as the Grand Canyon! Titania got a little bigger, and the ground cracked open.',
      source: 'https://en.wikipedia.org/wiki/Titania_(moon)',
      clue: {
        text: 'Find a giant canyon with bright walls. It goes on, and on, and on!',
        sketch: 'M22 4L30 26L26 44L40 66L58 78L70 96M44 4L50 24L46 40L58 56L76 68L92 90M32 10L40 34L36 44L50 62L68 74L80 94',
        where: [
          { lat: -6, lon: -38, size: 14 },
          { lat: -26, lon: -29, size: 15 },
          { lat: -45, lon: -12, size: 15 },
          { lat: -57, lon: 14, size: 14 },
        ],
      },
    },
    {
      id: 'titania-ursula',
      title: 'Ursula crater',
      lat: -14,
      lon: 49,
      level: 'known',
      text: 'A space rock crashed here and splashed bright stuff all around. Splat, like a snowball on a wall!',
      source: 'https://en.wikipedia.org/wiki/Titania_(moon)',
      clue: {
        text: 'Find a bright splat, right beside a crack in the ground.',
        sketch: 'M44 50a18 18 0 1 0 36 0a18 18 0 1 0 -36 0M62 24V6M62 76V94M86 50H97M80 32L92 20M80 68L92 80M46 34L38 22M46 66L38 78M22 4L16 30L24 52L14 74L20 96M10 6L4 32L12 52L3 74L8 96',
        where: [{ lat: -14, lon: 50, size: 15 }],
      },
    },
    {
      id: 'titania-gertrude',
      title: 'Gertrude crater',
      lat: -16,
      lon: -75,
      level: 'known',
      // 326 kilometers, or 203 miles.
      text: 'This is the biggest crater we have found on Titania. It would take a car about three hours to drive across it!',
      source: 'https://en.wikipedia.org/wiki/Titania_(moon)',
      clue: {
        text: 'Find a giant crater with a mountain in the middle.',
        sketch: 'M4 56a46 34 0 1 0 92 0a46 34 0 1 0 -92 0M16 58a34 23 0 1 0 68 0a34 23 0 1 0 -68 0M36 64L50 38L64 64zM46 46L51 50L55 46',
        where: [{ lat: -16, lon: -75, size: 16 }],
      },
    },
    {
      id: 'titania-cliff',
      title: 'Roussillon Rupes',
      lat: -20,
      lon: 22,
      level: 'known',
      // 402 kilometers.
      text: 'This cliff is 250 miles long! The ground cracked, and one side slid down, like a giant step.',
      source: 'https://en.wikipedia.org/wiki/Titania_(moon)',
      clue: {
        text: 'Find a long, bright cliff, like one giant step in the ground.',
        sketch: 'M30 4L38 30L32 52L44 74L40 96M30 4L48 10L56 36L50 58L62 78L58 98L40 96M38 30L56 36M32 52L50 58M44 74L62 78',
        where: [{ lat: -21, lon: 21, size: 13 }],
      },
    },
    {
      id: 'titania-ocean',
      title: 'Deep, deep down',
      lat: -52,
      lon: 118,
      level: 'think',
      text: 'There may be salty water deep under all this ice, warm enough to stay wet. Nobody has checked yet!',
      source: 'https://www.jpl.nasa.gov/news/new-study-of-uranus-large-moons-shows-4-may-hold-water/',
    },
  ],
  world: {
    // It pulls at 0.36 meters per second squared, and Earth at 9.81.
    weight: 0.0365,
    air: false,
    ground: '#b3a59b',
    rock: '#554a46',
    layers: ['#c4b7ac', '#a0928a', '#7d706a', '#5b504c'],
    cave: '#120f16',
    sky: 'space',
    inSky: { world: 'uranus', size: 9.5 },
  },
  land: {
    gravity: 1.4,
    intro: 'Titania is about half ice and half rock. Hold the button to slow down, and land gently!',
    landed: 'You landed on the biggest moon of Uranus! Tap the astronaut to jump.',
  },
  puzzle: {
    kind: 'dig',
    intro: 'What is deep inside Titania? We can find out by listening! Dig up rocks with metal in them, to build a listening machine.',
    treasure: { name: 'metal', color: '#ffc27d', glow: '#b8651b', clue: '#ffd9a8' },
    twists: ['tough'],
    icy: true,
    reward: QUAKE_LISTENER,
    rewardName: 'Quake listener',
    steps: [
      'Melt the metal, and build a machine that feels the ground shake, even a tiny bit.',
      'A shake goes fast through some things, and slowly through others. That tells us what is down there!',
      'A real robot named InSight listened to Mars this way. It felt lots of quakes!',
    ],
    source: 'https://science.nasa.gov/mission/insight/',
  },
}
