import { ICE, STATIC_CATCHER, type Place } from './place'

/**
 * Hyperion tumbles, so nobody can tell which side is up, and its maps start anywhere:
 * https://en.wikipedia.org/wiki/Hyperion_(moon). These places are where they look right on our model.
 */
export const hyperion: Place = {
  id: 'hyperion',
  name: 'Hyperion',
  need: 9.75,
  face: 40,
  moonOf: 'saturn',
  sideTrip: true,
  // https://science.nasa.gov/saturn/moons/hyperion/
  welcome: 'Welcome to Hyperion! Is it a moon, or a giant sponge? It has holes everywhere!',
  facts: [
    {
      id: 'hyperion-bite',
      title: 'A giant bite',
      lat: 5,
      lon: -90,
      level: 'known',
      // About 155 miles, on a moon that is 225 miles long.
      text: 'This crater is so big, it looks like somebody took a bite out of the moon! It is more than half as wide as all of Hyperion.',
      source: 'https://en.wikipedia.org/wiki/Hyperion_(moon)',
      clue: {
        text: 'Find the biggest hole of all. It looks like a giant took a bite!',
        sketch: 'M62 8Q96 20 92 54T48 94Q14 90 8 56Q22 62 32 52Q30 40 42 36Q42 22 56 22Q58 14 62 8Z',
        where: [{ lat: 5, lon: -90, size: 22 }],
      },
      photo: {
        real: 'photo',
        note: 'Colors made stronger',
        alt: 'The lumpy moon Hyperion with a giant crater that covers most of the side we see.',
        credit: 'NASA/JPL/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/odd-world/',
      },
    },
    {
      id: 'hyperion-helios',
      title: 'Helios',
      lat: 38,
      lon: 92,
      level: 'known',
      text: 'This crater has a hill in the middle! It is named Helios, like the Sun in very old stories.',
      source: 'https://en.wikipedia.org/wiki/Hyperion_(moon)',
      clue: {
        text: 'Find a big, round hole with a little hill in the middle.',
        sketch: 'M12 50a38 38 0 1 0 76 0a38 38 0 1 0 -76 0M36 58Q50 30 64 58Z',
        where: [{ lat: 38, lon: 92, size: 18 }],
      },
    },
    {
      id: 'hyperion-potato',
      title: 'Shaped like a potato',
      lat: 0,
      lon: 0,
      level: 'known',
      text: 'This is one end of Hyperion! It is not round like a ball. It is long, like a potato. No other lumpy moon of Saturn is as big.',
      source: 'https://science.nasa.gov/photojournal/cosmic-blasting-zone',
      clue: {
        text: 'Hyperion is long, like a potato. Find one of its two ends!',
        sketch: 'M10 56Q8 30 34 26T72 24Q94 32 90 54T62 76T26 76Q12 72 10 56ZM84 50h.1M34 44h.1M54 58h.1',
        where: [
          { lat: 0, lon: 0, size: 18 },
          { lat: 0, lon: 180, size: 18 },
        ],
      },
      photo: {
        real: 'photo',
        alt: 'The whole moon Hyperion: long and lumpy like a potato, and full of holes.',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/farewell-to-hyperion/',
      },
    },
    {
      id: 'hyperion-ridge',
      title: 'The long ridge',
      lat: 47,
      lon: -90,
      level: 'known',
      text: 'This long hill is called a ridge! It is named after the people who discovered Hyperion: Bond and Lassell.',
      source: 'https://en.wikipedia.org/wiki/List_of_geological_features_on_Hyperion',
      clue: {
        text: 'Find a long, skinny hill. It looks like the back of a sleeping dinosaur!',
        sketch: 'M4 66Q16 40 30 42Q40 28 54 36Q68 28 76 44Q88 46 96 66M22 58l6-8M46 52l6-8M68 54l6-6',
        where: [{ lat: 48, lon: -90, size: 18 }],
      },
    },
    {
      id: 'hyperion-sponge',
      title: 'Full of holes',
      lat: -14,
      lon: 40,
      level: 'known',
      text: 'Hyperion is almost half empty inside, like a sponge! When a space rock hits it, the ground just gets squished.',
      source: 'https://science.nasa.gov/saturn/moons/hyperion/',
      photo: {
        real: 'photo',
        alt: 'The ground of Hyperion close up. It is full of deep holes, like a sponge.',
        credit: 'NASA/JPL-Caltech/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/spongy-surface/',
      },
    },
    {
      id: 'hyperion-tumble',
      title: 'It tumbles!',
      lat: 24,
      lon: 30,
      level: 'known',
      text: 'Other moons spin nicely. Hyperion tumbles all over the place, and nobody can say how it will turn next!',
      source: 'https://science.nasa.gov/saturn/moons/hyperion/',
      photo: {
        real: 'photos',
        note: 'Hyperion six times',
        alt: 'Six small pictures of Hyperion, turned a different way in each one.',
        credit: 'NASA/JPL/Space Science Institute',
        page: 'https://science.nasa.gov/photojournal/hyperion-hoopla/',
      },
    },
  ],
  world: {
    // It pulls at about 0.02 meters per second squared, and Earth at 9.81.
    weight: 0.002,
    air: false,
    ground: '#c9a888',
    rock: '#7d5f49',
    layers: ['#d3b496', '#b08c6e', '#8b6a51', '#694d3a'],
    cave: '#1a100b',
    sky: 'space',
    inSky: { world: 'saturn', size: 11 },
    tumbles: true,
  },
  land: {
    gravity: 0.9,
    intro: 'Whoa, the whole sky is spinning! That is because Hyperion tumbles. We made it faster, so you can see it. Now land gently!',
    landed: 'You landed on Hyperion! You only weigh as much as a slice of bread here. Tap the astronaut to jump!',
  },
  puzzle: {
    kind: 'dig',
    intro: 'Hyperion is made of ice, with lots of empty space in between. Dig for ice in the giant sponge!',
    treasure: ICE,
    twists: ['boom'],
    icy: true,
    reward: STATIC_CATCHER,
    rewardName: 'Zap catcher',
    steps: [
      'You got the ice! Careful, the ground here is full of static electricity.',
      'That is the zap you feel when you touch a doorknob after walking on a rug.',
      'A robot named Cassini got zapped by Hyperion from more than a thousand miles away! It was not hurt.',
    ],
    source: 'https://www.jpl.nasa.gov/news/cassini-caught-in-hyperions-particle-beam/',
  },
}
