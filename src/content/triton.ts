import { COLD_CAMERA, type Place } from './place'

export const triton: Place = {
  id: 'triton',
  name: 'Triton',
  // Close to Neptune, so the same rocket gets there.
  need: 7,
  face: 108,
  moonOf: 'neptune',
  // -391 degrees Fahrenheit: https://science.nasa.gov/neptune/moons/triton/
  welcome: 'Welcome to Triton, the biggest moon of Neptune! It is one of the coldest places we know. But something here is shooting up into the sky!',
  facts: [
    {
      id: 'triton-melon',
      title: 'Melon skin',
      lat: 18,
      lon: -28,
      level: 'known',
      text: 'Scientists call this the cantaloupe ground, because it looks like the skin of a melon!',
      source: 'https://science.nasa.gov/photojournal/triton-false-color-of-cantaloupe-terrain/',
      clue: {
        text: 'Find ground that looks like the skin of a melon.',
        sketch:
          'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M24 20L34 36L20 48L8 44M34 36L52 34L62 12M52 34L64 48L86 34M64 48L58 66L36 66L20 48M58 66L72 82M36 66L30 86M64 48L92 60',
        where: [{ lat: 18, lon: -28, size: 24 }],
      },
      photo: {
        real: 'photo',
        alt: 'Bumpy ground on Triton with round dents and ridges, like the skin of a melon.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/triton-high-resolution-view-of-northern-hemisphere/',
      },
    },
    {
      id: 'triton-plumes',
      title: 'Dark smoke',
      lat: -49,
      lon: 2,
      level: 'known',
      text: 'Gas and dark dust shoot out of the ice here, five miles high! Then the wind blows it sideways, and it leaves these smudges.',
      source: 'https://science.nasa.gov/photojournal/triton-south-polar-terrain',
      clue: {
        text: 'Find dark smudges on the pink ice, like somebody wiped it with dirty fingers.',
        sketch: 'M10 30Q34 14 62 22Q40 36 10 30M30 60Q58 40 92 48Q64 68 30 60M8 88Q34 70 66 78Q42 94 8 88',
        where: [
          { lat: -49, lon: 2, size: 20 },
          { lat: -52, lon: 35, size: 18 },
          { lat: -52, lon: -36, size: 18 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'Long, dark smudges on the bright ice of Triton.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/triton-south-polar-terrain/',
      },
    },
    {
      id: 'triton-lake',
      title: 'Frozen lake',
      lat: 28,
      lon: 24,
      level: 'think',
      text: 'Maybe an ice volcano filled this hole with slushy ice, and it froze flat. It would make a giant ice rink!',
      source: 'https://www.jpl.nasa.gov/images/pia12184-tritons-volcanic-plains/',
      clue: {
        text: 'Find a flat, round, white lake with steps around it.',
        sketch: 'M6 50q2 -40 44 -42q46 4 44 42q-4 42 -46 42q-40 -4 -42 -42M20 50q2 -28 30 -29q30 2 30 29q-2 28 -31 28q-27 -2 -29 -28M38 46h14M50 58h14',
        where: [{ lat: 28, lon: 24, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'A flat, round plain on Triton with steps around its edge and one small crater.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/complex-geologic-history-of-triton/',
      },
    },
    {
      id: 'triton-valley',
      title: 'The long crack',
      lat: 14,
      lon: 71,
      level: 'known',
      text: 'The ice pulled apart here! This valley is so wide that it would take half an hour to drive across.',
      // About 35 kilometers, or 22 miles, at 45 miles per hour.
      source: 'https://science.nasa.gov/photojournal/triton-faults',
      clue: {
        text: 'Find a long, dark crack with a thin line down its middle, like a road.',
        sketch: 'M6 74L74 6M26 94L94 26M18 82L26 74M36 64L44 56M54 46L62 38M72 28L80 20',
        where: [
          { lat: 14, lon: 71, size: 17 },
          { lat: 0, lon: 60, size: 13 },
          { lat: 27, lon: 84, size: 13 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'A long valley on Triton with a thin ridge down its middle.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/triton-faults/',
      },
    },
    {
      id: 'triton-backward',
      title: 'The backward moon',
      lat: -8,
      lon: 102,
      level: 'think',
      text: 'Triton goes around the wrong way! Maybe it used to fly around the Sun, all alone, until Neptune caught it.',
      source: 'https://science.nasa.gov/neptune/moons/triton/',
      photo: {
        real: 'photo',
        note: 'Big Neptune and little Triton',
        alt: 'Two thin sickles in the dark: a big one is Neptune, and a tiny one is Triton.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/crescents-of-neptune-and-triton/',
      },
    },
    {
      id: 'triton-unseen',
      title: 'The side nobody knows',
      lat: 6,
      lon: -165,
      level: 'known',
      text: 'Nobody knows what this side looks like up close! Only one robot ever flew by, and it could not see everything.',
      source: 'https://www.jpl.nasa.gov/news/proposed-nasa-mission-would-visit-neptunes-curious-moon-triton/',
      photo: {
        real: 'photos',
        note: 'The part we do know',
        alt: 'A part of the moon Triton with pink ice and green ground. The rest is missing.',
        credit: 'NASA/JPL/USGS',
        page: 'https://science.nasa.gov/photojournal/global-color-mosaic-of-triton/',
      },
    },
  ],
  world: {
    // It pulls at 0.78 meters per second squared, and Earth at 9.81.
    weight: 0.079,
    // Far too thin for a parachute.
    air: false,
    ground: '#ecd0c8',
    rock: '#a08c86',
    layers: ['#f4dcd4', '#d9c3c0', '#a9b7bd', '#75878f'],
    cave: '#191c2c',
    sky: 'space',
    // About 17 times as wide as our Moon looks to us.
    inSky: { world: 'neptune', size: 13 },
  },
  land: {
    gravity: 1.25,
    intro: 'Look how blue Neptune is! Triton is covered in frozen air. Hold the button to slow down, and land gently!',
    landed: 'You landed on Triton! You weigh almost nothing here. Tap the astronaut to jump super high!',
  },
  puzzle: {
    kind: 'dig',
    // Frozen nitrogen: https://science.nasa.gov/neptune/moons/triton/
    intro: 'The air here is so cold that it froze and fell down as ice! Dig some up. But look out for the spots that shoot out gas!',
    treasure: { name: 'frozen air', color: '#d3f0ff', glow: '#4a9fd0', clue: '#c9ecff' },
    // Real gas: Voyager 2 saw it shoot out of the ice.
    twists: ['tough', 'gas'],
    icy: true,
    reward: COLD_CAMERA,
    rewardName: 'Super-cold camera',
    steps: [
      'Frozen air is great for keeping a camera super cold!',
      'Everything warm glows a tiny bit, even a camera. So a cold camera can see things that are really faint.',
      'Real telescopes on Earth do it too: they cool their cameras with nitrogen, the same stuff as this ice!',
      'Now your camera shows you which way to turn. And your telescope can see more in one look!',
    ],
    source: 'https://asd.gsfc.nasa.gov/archive/hubble/ncs-story/event-02.html',
  },
}
