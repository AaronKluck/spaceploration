import { DRAGONFLY, ICE, type Place } from './place'

export const titan: Place = {
  id: 'titan',
  name: 'Titan',
  // Close to Saturn, so the same rocket gets there.
  need: 9.75,
  face: 70,
  moonOf: 'saturn',
  // https://science.nasa.gov/saturn/moons/titan/facts/
  welcome: 'Welcome to Titan, Saturn’s biggest moon! It is the only moon with thick air, and orange haze hides everything. What is down there?',
  facts: [
    {
      id: 'titan-sea',
      title: 'Kraken Sea',
      lat: 66,
      lon: 50,
      level: 'known',
      // About 150,000 square miles, like the Caspian Sea, the biggest lake on Earth.
      text: 'These are real seas, but not water! It is so cold here that natural gas turns into a liquid. The biggest sea is as big as the biggest lake on Earth.',
      source: 'https://science.nasa.gov/resource/titan-polar-maps-2015/?category=images',
      clue: {
        text: 'Find a big, dark sea with wiggly shores. But do not drink it!',
        sketch: 'M20 30q8 -14 22 -8q10 -12 22 -2q18 -2 18 14q14 10 2 24q4 16 -14 18q-10 14 -24 4q-16 6 -20 -10q-16 -6 -8 -20q-6 -12 2 -20M34 40q8 -5 16 0t16 0M36 54q8 -5 16 0t16 0',
        where: [
          { lat: 66, lon: 48, size: 17 },
          { lat: 79, lon: 114, size: 16 },
        ],
      },
    },
    {
      id: 'titan-dunes',
      title: 'Dark dunes',
      lat: -5,
      lon: 165,
      level: 'think',
      text: 'These lines are giant hills of dark sand, and the wind made them! The sand might look like coffee grounds.',
      source: 'https://science.nasa.gov/saturn/moons/titan/facts/',
      clue: {
        text: 'Find lots of dark lines, side by side, like a giant used a comb.',
        sketch: 'M4 16q23 -8 46 0t46 0M4 32q23 -8 46 0t46 0M4 48q23 -8 46 0t46 0M4 64q23 -8 46 0t46 0M4 80q23 -8 46 0t46 0',
        where: [
          { lat: -5, lon: 165, size: 22 },
          { lat: -6, lon: 105, size: 20 },
          { lat: 8, lon: 0, size: 20 },
          { lat: -8, lon: 40, size: 16 },
        ],
      },
    },
    {
      id: 'titan-crater',
      title: 'Menrva',
      lat: 20,
      lon: -87,
      level: 'known',
      // About 400 kilometers across, so about four hours at 60 miles per hour.
      text: 'This is the biggest crater on Titan! It would take you about four hours to drive across it.',
      source: 'https://science.nasa.gov/missions/cassini/cassinis-radar-spots-giant-crater-on-titan/',
      clue: {
        text: 'Find a giant round hole. Something huge crashed here!',
        sketch: 'M6 50a44 42 0 1 0 88 0a44 42 0 1 0 -88 0M18 50a32 30 0 1 0 64 0a32 30 0 1 0 -64 0M40 50q4 -8 10 -7q8 0 10 7q-3 8 -10 7q-8 0 -10 -7',
        where: [{ lat: 20, lon: -87, size: 16 }],
      },
    },
    {
      id: 'titan-doom',
      title: 'Doom Mons',
      lat: -14.6,
      lon: -40.4,
      level: 'think',
      text: 'This mountain is named Doom! It could be a volcano that shoots out ice instead of lava.',
      source: 'https://www.jpl.nasa.gov/images/pia13695-flyover-of-sotra-facula-titan/',
      clue: {
        text: 'Find a bright mountain with a deep, dark hole right beside it.',
        sketch: 'M4 80L34 24L42 32L50 26L70 80zM30 40L38 46L46 38M72 78a11 6 0 1 0 22 0a11 6 0 1 0 -22 0',
        where: [{ lat: -14.6, lon: -38, size: 16 }],
      },
    },
    {
      id: 'titan-huygens',
      title: 'A robot landed here',
      lat: -10.25,
      lon: 167.7,
      level: 'known',
      text: 'A robot named Huygens floated down here on a parachute. No other robot has ever landed so far from home!',
      source: 'https://science.nasa.gov/mission/cassini-huygens/',
    },
    {
      id: 'titan-wings',
      title: 'Flap your arms!',
      lat: 38,
      lon: 130,
      level: 'think',
      text: 'The air is so thick, and you are so light here, that you could fly like a bird! You just need wings on your arms, and a very warm suit.',
      source: 'https://science.nasa.gov/resource/scientist-for-a-day-option-2-titan/',
    },
  ],
  world: {
    // It pulls at 1.35 meters per second squared, and Earth at 9.81.
    weight: 0.138,
    air: true,
    ground: '#c98a45',
    rock: '#6e4320',
    layers: ['#d39a52', '#a66c33', '#7c4a24', '#523018'],
    cave: '#1d0f08',
    sky: 'titan',
    haze: '#d98f35',
  },
  land: {
    gravity: 1.4,
    intro: 'The air here is thicker than on Earth, so a parachute works great! Open it, and land gently.',
    landed: 'You landed on Titan! The sky is orange all day long. Tap the astronaut to jump.',
  },
  puzzle: {
    kind: 'dig',
    // https://www.jpl.nasa.gov/images/pia18309-frozen-paradise/
    intro: 'It is so cold here that ice is as hard as rock! Dig up some old ice, and see what is mixed into it.',
    treasure: { ...ICE, name: 'old ice' },
    twists: ['tough', 'boom'],
    icy: true,
    reward: DRAGONFLY,
    rewardName: 'Dragonfly robot',
    steps: [
      'Scientists want to know what is in the ground here. It could tell us how life begins!',
      'So they are building a flying robot named Dragonfly. It has eight pairs of spinning blades.',
      'It will hop from place to place, and it has a nuclear battery, just like yours!',
      'It has not left Earth yet. It will take about six years to get here!',
    ],
    source: 'https://science.nasa.gov/mission/dragonfly/',
  },
}
