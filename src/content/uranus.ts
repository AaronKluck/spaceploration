import { NUCLEAR_BATTERY, SLINGSHOT, type Sight } from './place'

/** An icy giant without ground, so he looks at it from above and then lands on one of its moons. */
export const uranus: Sight = {
  id: 'uranus',
  name: 'Uranus',
  need: 10.4,
  face: 200,
  requires: [SLINGSHOT, NUCLEAR_BATTERY],
  sun: 'dark',
  welcome: 'Welcome to Uranus! This planet lies on its side. There is no ground, but we can catch diamonds, or visit its moons!',
  facts: [
    {
      id: 'uranus-aurora',
      title: 'Glowing lights',
      lat: -24,
      lon: 42,
      level: 'known',
      // Hubble saw them in 2011, 2012 and 2014. Where they are on our Uranus is only roughly right.
      text: 'Uranus has lights that glow in the sky! They are called auroras. Earth has them too, close to the North Pole and the South Pole.',
      source: 'https://science.nasa.gov/missions/hubble/hubble-spots-auroras-on-uranus/',
      clue: {
        text: 'Find purple lights that glow, like fireworks in the sky!',
        sketch: 'M50 50V8M50 50L78 18M50 50L92 44M50 50L84 78M50 50V92M50 50L18 80M50 50L8 46M50 50L20 18M64 12l4 -6M88 28l7 -3M92 62l6 3M68 88l4 7M32 90l-4 6M10 64l-6 3M10 28l-6 -4M34 12l-3 -7',
        where: [{ lat: -24, lon: 42, size: 17 }],
      },
      photo: {
        real: 'photos',
        alt: 'The blue planet Uranus with a white, glowing patch of light on it.',
        credit: 'ESA/Hubble & NASA, L. Lamy/Observatoire de Paris',
        page: 'https://science.nasa.gov/missions/hubble/hubble-spots-auroras-on-uranus/',
        terms: 'https://esahubble.org/copyright/',
      },
    },
    {
      id: 'uranus-dark-spot',
      title: 'A dark spot',
      lat: 27,
      lon: 118,
      level: 'known',
      // 1,100 by 1,900 miles.
      text: 'A space telescope named Hubble saw a dark spot like this in 2006. It was a giant, spinning storm, bigger than all of Alaska!',
      source: 'https://science.nasa.gov/missions/hubble/hubble-discovers-dark-cloud-in-the-atmosphere-of-uranus',
      clue: {
        text: 'Find a dark blue spot in the clouds. It looks like a giant eye!',
        sketch: 'M6 50Q50 14 94 50Q50 86 6 50zM24 50Q50 30 76 50Q50 70 24 50zM14 26Q50 -2 86 26',
        where: [{ lat: 27, lon: 118, size: 17 }],
      },
      photo: {
        real: 'photo',
        note: 'The spot is in the white box',
        alt: 'Uranus with blue stripes, and a small dark spot inside a white box.',
        credit: 'NASA, ESA, L. Sromovsky, P. Fry, H. Hammel, K. Rages',
        page: 'https://science.nasa.gov/missions/hubble/hubble-discovers-dark-cloud-in-the-atmosphere-of-uranus/',
      },
    },
    {
      id: 'uranus-storm',
      title: 'Bright storms',
      lat: 32,
      lon: -20,
      level: 'known',
      // Eight storms on two nights, and one that people with small telescopes could see.
      text: 'In 2014, big storms popped up on Uranus. One was so bright that people could see it from their own backyards, with telescopes!',
      source: 'https://arxiv.org/abs/1501.01309',
      clue: {
        text: 'Find a big, bright, white cloud, with two little ones close by.',
        sketch: 'M22 62Q8 60 12 46Q16 34 30 38Q36 20 54 26Q66 16 76 32Q92 34 88 50Q86 62 70 60zM6 84Q14 76 26 84Q14 92 6 84zM66 84Q78 74 92 84Q78 94 66 84z',
        where: [{ lat: 32, lon: -20, size: 17 }],
      },
      photo: {
        real: 'photo',
        alt: 'Uranus in 2014 with bright white storm clouds on its blue stripes.',
        credit: 'NASA, ESA, STScI',
        page: 'https://science.nasa.gov/missions/hubble/hubble-monitors-changing-weather-and-seasons-at-jupiter-and-uranus/',
      },
    },
    {
      id: 'uranus-hat',
      title: 'A white hat',
      lat: 80,
      lon: 180,
      level: 'known',
      // A year is 84 Earth years, so each season is about 21: https://science.nasa.gov/uranus/facts/
      text: 'When it is summer at this end, Uranus gets a white hat made of haze. One summer here lasts 21 years!',
      source: 'https://science.nasa.gov/missions/hubble/hubble-monitors-changing-weather-and-seasons-at-jupiter-and-uranus/',
      clue: {
        text: 'Find the white hat that Uranus is wearing. Remember, Uranus lies on its side!',
        sketch: 'M8 50a42 42 0 1 0 84 0a42 42 0 1 0 -84 0M60 9.2Q46 50 60 90.8M68 12Q56 50 68 88',
        where: [{ lat: 90, lon: 0, size: 24 }],
      },
      photo: {
        real: 'photo',
        alt: 'Uranus in 2022 with a big, white patch of haze over its pole, like a hat.',
        credit: 'NASA, ESA, STScI',
        page: 'https://science.nasa.gov/missions/hubble/hubble-monitors-changing-weather-and-seasons-at-jupiter-and-uranus/',
      },
    },
    {
      id: 'uranus-side',
      title: 'Lying on its side',
      lat: 4,
      lon: 170,
      level: 'think',
      text: 'Other planets spin like tops, but Uranus rolls like a ball! Something as big as Earth may have crashed into it and tipped it over.',
      source: 'https://science.nasa.gov/uranus/facts/',
      photo: {
        real: 'photo',
        note: 'Not its real colors',
        alt: 'Uranus with its rings standing up around it, and little moons beside them.',
        credit: 'NASA/JPL/STScI',
        page: 'https://science.nasa.gov/photojournal/pj-hubble-finds-many-bright-clouds-on-uranus/',
      },
    },
    {
      id: 'uranus-smell',
      title: 'Stinky clouds',
      lat: 8,
      lon: -100,
      level: 'known',
      text: 'Pew! The clouds here have the same gas in them that makes rotten eggs stink. Good thing you have a space helmet!',
      source: 'https://www.jpl.nasa.gov/news/what-uranus-cloud-tops-have-in-common-with-rotten-eggs/',
    },
    {
      id: 'uranus-robot',
      title: 'Only one visitor',
      lat: -48,
      lon: -40,
      level: 'known',
      text: 'Only one robot has ever been here! Its name is Voyager 2. It flew right past in 1986, and it is still flying!',
      source: 'https://science.nasa.gov/uranus/exploration/',
      photo: {
        real: 'photo',
        note: 'Voyager 2 looks back',
        alt: 'A thin, pale blue sickle in the dark: Uranus, seen by the robot Voyager 2 as it flew away.',
        credit: 'NASA/JPL',
        page: 'https://science.nasa.gov/photojournal/uranus-final-image/',
      },
    },
  ],
  puzzle: {
    kind: 'roll',
    // https://www6.slac.stanford.edu/news/2022-09-02-diamond-rain-giant-icy-planets-could-be-more-common-previously-thought
    intro: 'Scientists think it could rain diamonds deep inside Uranus! No robot can go down there yet. So let’s imagine one, and catch some!',
    levels: [
      [
        { size: 5, turns: 3, walls: 4, diamonds: 1, gentle: true },
        { size: 5, turns: 4, walls: 4, diamonds: 1, hot: 2, gentle: true },
        { size: 5, turns: 5, walls: 4, diamonds: 2, hot: 2, gentle: true },
      ],
      // Two stars: bubbles float up while everything else falls down, so he has to think both ways at once.
      [
        { size: 5, turns: 4, walls: 3, diamonds: 1, bubbles: 1 },
        { size: 5, turns: 5, walls: 4, diamonds: 1, bubbles: 1, hot: 1 },
        { size: 6, turns: 5, walls: 5, diamonds: 2, bubbles: 1, hot: 1 },
        { size: 6, turns: 6, walls: 5, diamonds: 2, bubbles: 1, hot: 2 },
        { size: 6, turns: 7, walls: 7, diamonds: 2, bubbles: 2, hot: 2 },
      ],
      // Three stars: loose rocks are tools. One can stand in the way, or close a hot hole. In the end the bubbles are back too.
      [
        { size: 5, turns: 4, walls: 3, diamonds: 1, rocks: 1 },
        { size: 5, turns: 5, walls: 3, diamonds: 1, rocks: 1, hot: 1, plug: true },
        { size: 6, turns: 6, walls: 5, diamonds: 2, rocks: 1, hot: 2, plug: true },
        { size: 6, turns: 7, walls: 6, diamonds: 2, rocks: 2, hot: 2 },
        { size: 6, turns: 6, walls: 5, diamonds: 1, rocks: 1, bubbles: 1 },
        { size: 6, turns: 7, walls: 6, diamonds: 2, rocks: 1, bubbles: 1, hot: 1, plug: true },
        { size: 6, turns: 8, walls: 7, diamonds: 2, rocks: 1, bubbles: 2, hot: 2, plug: true },
      ],
    ],
    reward: 'lightSail',
    rewardName: 'Giant light sail',
    steps: [
      'Diamonds are made of carbon. Carbon can also make long poles that are super light and strong!',
      'Those poles can hold up a giant, shiny sail. Sunlight pushes on it, very softly, so it needs no fuel!',
      'Small light sails have really flown in space. A giant one is still only an idea.',
      'Sunlight is weak out here. So the sail opens close to the Sun, gets super fast, and then zooms all the way out!',
    ],
    source: 'https://www.nasa.gov/mission/acs3/',
  },
}
