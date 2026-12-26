import { FUSION_ENGINE, SLINGSHOT, type Sight } from './place'

/** A cold, windy giant without ground, so he looks at it from above and then lands on its moon Triton. */
export const neptune: Sight = {
  id: 'neptune',
  name: 'Neptune',
  need: 13.5,
  face: 70,
  // The slingshot makes the trip start at Jupiter.
  requires: [SLINGSHOT, 'lightSail'],
  // Sunlight is about 900 times weaker than on Earth: https://science.nasa.gov/neptune/neptune-facts/
  sun: 'dark',
  // https://science.nasa.gov/neptune/neptune-facts/
  welcome: 'Welcome to Neptune, the farthest planet of all! There is no ground here, just clouds and super strong wind.',
  facts: [
    {
      id: 'neptune-spot',
      title: 'Great Dark Spot',
      lat: -20,
      lon: 30,
      level: 'known',
      text: 'A robot named Voyager saw a storm here, as big as Earth! That one is gone now. But Neptune keeps making new ones.',
      source: 'https://science.nasa.gov/neptune/neptune-facts/',
      clue: {
        text: 'Find a giant dark storm, with white clouds on its edge.',
        sketch: 'M6 46a44 26 0 1 0 88 0a44 26 0 1 0 -88 0M22 46a28 13 0 1 0 56 0a28 13 0 1 0 -56 0M14 78q18 14 38 11t34 -13M30 88q18 8 40 -1',
        where: [{ lat: -20, lon: 30, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'A giant dark blue storm on Neptune with white clouds along its edge.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/neptune-great-dark-spot-in-high-resolution/',
      },
    },
    {
      id: 'neptune-scooter',
      title: 'Scooter',
      lat: -42,
      lon: 112,
      level: 'known',
      text: 'This cloud zooms around Neptune faster than the big storms do. So scientists named it Scooter!',
      source: 'https://science.nasa.gov/photojournal/neptune-scooter',
      clue: {
        text: 'Find one small, bright white cloud, all by itself.',
        sketch: 'M24 60q-14 -2 -12 -14q4 -12 18 -8q8 -16 26 -11q16 -4 20 11q14 0 13 13q-2 10 -16 9zM4 74h30M10 86h40',
        where: [{ lat: -42, lon: 112, size: 16 }],
      },
      photo: {
        real: 'photo',
        alt: 'One small, bright white cloud on the blue planet Neptune.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/neptune-scooter/',
      },
    },
    {
      id: 'neptune-eye',
      title: 'Little dark storm',
      lat: -54,
      lon: -70,
      level: 'known',
      text: 'White clouds sit right in the middle of this storm! Every storm here moves at its own speed, so they pass each other, like race cars.',
      source: 'https://science.nasa.gov/photojournal/neptune-scooter',
      clue: {
        text: 'Find a small, dark storm with a white middle. It looks like an eye!',
        sketch: 'M6 50Q50 4 94 50Q50 96 6 50M34 50a16 16 0 1 0 32 0a16 16 0 1 0 -32 0M45 50a5 5 0 1 0 10 0a5 5 0 1 0 -10 0',
        where: [{ lat: -54, lon: -70, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'A dark storm on Neptune with white clouds in the middle. It looks like an eye.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/neptunes-dark-spot-d2-at-high-resolution/',
      },
    },
    {
      id: 'neptune-streaks',
      title: 'Clouds with shadows',
      lat: 29,
      lon: -122,
      level: 'known',
      text: 'These clouds float super high. So high that you can see their shadows on the blue clouds below!',
      source: 'https://science.nasa.gov/photojournal/neptune-clouds-showing-vertical-relief',
      clue: {
        text: 'Find long, thin, white stripes, side by side.',
        sketch: 'M12 20Q50 12 86 22M6 40Q46 30 94 42M12 60Q52 50 92 62M20 80Q52 72 84 82',
        where: [{ lat: 29, lon: -122, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'Long, thin white clouds on Neptune, with their shadows on the blue clouds below.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/neptune-clouds-showing-vertical-relief/',
      },
    },
    {
      id: 'neptune-wind',
      title: 'The strongest wind',
      lat: 22,
      lon: 45,
      level: 'known',
      text: 'Neptune has the strongest wind of all the planets! It blows four times as fast as the strongest wind on Earth.',
      // More than 1,200 miles per hour, and about 250 on Earth.
      source: 'https://science.nasa.gov/neptune/neptune-facts/',
      photo: {
        real: 'photo',
        alt: 'The whole blue planet Neptune with a dark storm and thin white clouds.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/neptune-full-disk-view/',
      },
    },
  ],
  puzzle: {
    kind: 'tug',
    // Found in less than an hour, less than one degree from where he said: https://en.wikipedia.org/wiki/Discovery_of_Neptune
    intro: 'Long ago, nobody could see Neptune. But something tugged on Uranus! People worked out where to look, and there it was. Can you find hidden worlds like that?',
    levels: [
      // Fewer looks once the big planet is there, so he has to think about which ice it tugged.
      [{ tugs: 2 }, { tugs: 2, seen: 1, looks: 2 }, { tugs: 2, seen: 3, looks: 2 }],
      // Now he drops probes of his own, so the spots he chooses count.
      [{ tugs: 1, probes: 2 }, { tugs: 1, seen: 1, probes: 1 }, { tugs: 0, probes: 2 }, { tugs: 0, seen: 0, probes: 3 }, { tugs: 0, seen: 2, probes: 3 }],
      // Now it moves every night, so he has to look where it will be.
      [
        { tugs: 2, before: 2 },
        { tugs: 2, before: 2, seen: 1 },
        { tugs: 1, before: 2, probes: 1 },
        { tugs: 1, before: 2, seen: 1, probes: 2 },
        { tugs: 2, before: 2, ahead: 2 },
        { tugs: 1, before: 2, ahead: 2, probes: 1 },
        { tugs: 1, before: 2, seen: 1, ahead: 2, probes: 2 },
      ],
    ],
    reward: FUSION_ENGINE,
    rewardName: 'Fusion engine',
    steps: [
      'You found it, just like the real planet detectives!',
      'The air of Neptune has a tiny bit of special gas in it, called helium three.',
      'Scientists have a plan to collect it one day, and use it as fuel for a fusion engine.',
      'Fusion is what makes the Sun shine! So this engine is like a tiny Sun in a bottle.',
      'Nobody has built one yet. Maybe you will!',
    ],
    // The fuel. The engine: https://www.nasa.gov/directorates/stmd/niac/fusion-enabled-pluto-orbiter-and-lander/ The Sun: https://science.nasa.gov/sun/facts/
    source: 'https://ntrs.nasa.gov/citations/20150009496',
  },
}
