import { ICE, type Place } from './place'

export const moon: Place = {
  id: 'moon',
  name: 'The Moon',
  need: 2.6,
  // The far side, so that he has to look for the side he knows: https://science.nasa.gov/moon/tidal-locking/
  face: 150,
  welcome: 'You made it to the Moon! This is the far side. We never see it from Earth!',
  facts: [
    {
      id: 'moon-lava',
      title: 'Dark patches',
      lat: 33,
      lon: -16,
      level: 'known',
      text: 'The dark patches used to be hot lava. Long, long ago, it filled up giant holes.',
      source: 'https://science.nasa.gov/moon/facts/',
      clue: {
        // https://www.nasa.gov/solar-system/from-a-million-miles-away-nasa-camera-shows-moon-crossing-face-of-earth/
        text: 'Find the big, dark patches! They are on the side we can see from Earth.',
        sketch:
          'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M26 34q14 -16 26 -2q8 14 -8 20q-22 4 -18 -18M58 40q14 -8 20 4q2 18 -12 16q-14 -4 -8 -20M28 62q12 -4 16 6q-2 12 -12 8z',
        where: [
          { lat: 33, lon: -16, size: 17 },
          { lat: 28, lon: 18, size: 12 },
          { lat: 8, lon: 31, size: 14 },
          { lat: 10, lon: -50, size: 16 },
          { lat: 4, lon: -22, size: 9 },
        ],
      },
      photo: {
        real: 'photos',
        alt: 'The side of the Moon that we see from Earth, with big dark patches on the bright ground.',
        credit: 'NASA/GSFC/Arizona State University',
        page: 'https://science.nasa.gov/photojournal/nearside-spectacular/',
      },
    },
    {
      id: 'moon-craters',
      title: 'Tycho crater',
      // Beside the crater, so it does not cover it.
      lat: -51,
      lon: -11,
      level: 'known',
      text: 'Crash! A space rock smashed into the Moon here. Bright pieces flew out and made these long lines.',
      source: 'https://science.nasa.gov/image-detail/tycho-crater/',
      clue: {
        text: 'Find a crater with bright lines shooting out of it, like a firework!',
        sketch: 'M38 50a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M50 30V6M50 70V94M30 50H6M70 50H94M36 36L18 18M64 64L82 82M64 36L82 18M36 64L18 82',
        where: [{ lat: -43, lon: -11, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Tycho crater on the Moon: a bright spot with long bright lines shooting out of it.',
        credit: 'NASA/JPL/USGS',
        page: 'https://science.nasa.gov/photojournal/nearside-of-earths-moon-as-seen-by-the-clementine-spacecraft/',
      },
    },
    {
      id: 'moon-rings',
      title: 'Giant bullseye',
      lat: -19,
      lon: -93,
      level: 'think',
      text: 'A giant space rock crashed here! The broken rock may have sloshed around like water, and then stopped in rings.',
      source: 'https://science.nasa.gov/moon/lunar-craters/the-explosive-history-of-orientale-basin/',
      clue: {
        text: 'Find a giant bullseye! It has rings inside of rings.',
        sketch: 'M6 50a44 44 0 1 0 88 0a44 44 0 1 0 -88 0M20 50a30 30 0 1 0 60 0a30 30 0 1 0 -60 0M35 50a15 15 0 1 0 30 0a15 15 0 1 0 -30 0',
        where: [{ lat: -19, lon: -93, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Orientale basin on the Moon: a dark middle with big rings of mountains around it.',
        credit: 'NASA/GSFC/Arizona State University',
        page: 'https://science.nasa.gov/photojournal/orientale-basin/',
      },
    },
    {
      id: 'moon-ice',
      title: 'Dark craters',
      lat: -82,
      lon: 20,
      level: 'known',
      text: 'Some craters here never see the Sun. They are freezing cold, and there is ice inside!',
      source: 'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles/',
      clue: {
        text: 'Find some craters that are black inside. The Sun never shines in there!',
        sketch:
          'M8 34a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M50 68a20 20 0 1 0 40 0a20 20 0 1 0 -40 0M14 26H46M12 34H48M14 42H46M56 60H84M54 68H86M56 76H84',
        where: [{ lat: -86, lon: 60, size: 16 }],
      },
      photo: {
        real: 'photos',
        alt: 'Craters near the south pole of the Moon. They are completely black inside. The thin curved line was drawn on the map.',
        credit: 'NASA/GSFC/Arizona State University',
        page: 'https://science.nasa.gov/photojournal/the-lunar-south-pole/',
      },
    },
    {
      id: 'moon-apollo',
      title: 'First footprints',
      lat: 0.7,
      lon: 23.5,
      level: 'known',
      text: 'The first people landed here in 1969. Their footprints are still there! The Moon has no wind to blow them away.',
      source: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_11_30th.html',
      photo: {
        real: 'photo',
        note: 'Buzz Aldrin in 1969',
        alt: 'An astronaut in a white spacesuit stands beside the American flag on the Moon, with footprints all around.',
        credit: 'NASA',
        page: 'https://images.nasa.gov/details/as11-40-5874',
      },
    },
    {
      id: 'moon-birth',
      title: 'Where did it come from?',
      lat: 5,
      lon: 62,
      level: 'think',
      text: 'A world as big as Mars may have crashed into Earth. The pieces could have become the Moon!',
      source: 'https://science.nasa.gov/moon/formation/',
      photo: {
        real: 'photo',
        note: 'The Moon in front of Earth',
        alt: 'The gray Moon passing in front of the blue and white Earth, seen from far out in space.',
        credit: 'NASA/NOAA',
        page: 'https://images.nasa.gov/details/GSFC_20171208_Archive_e000670',
      },
    },
  ],
  world: {
    ground: '#a9a8a5',
    rock: '#737276',
    layers: ['#b9bac4', '#a5a8b4', '#9498a8', '#868a9c'],
    cave: '#17142f',
    sky: 'space',
  },
  puzzle: {
    kind: 'dig',
    intro: 'There is real ice hiding on the Moon! Dig it up before your drill runs out of battery!',
    treasure: ICE,
    reward: 'iceFuel',
    rewardName: 'Ice fuel tank',
    steps: [
      'Melt the ice to make water.',
      'Zap the water. It splits into hydrogen and oxygen!',
      'Hydrogen is great rocket fuel. It is light, so you can go farther!',
    ],
    source: 'https://ntrs.nasa.gov/citations/20205008303',
  },
}
