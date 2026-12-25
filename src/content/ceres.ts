import { ICE, type Place } from './place'

export const ceres: Place = {
  id: 'ceres',
  name: 'Ceres',
  need: 4.9,
  face: -110,
  requires: 'marsFuel',
  welcome: 'Welcome to Ceres! Something white is shining in a crater. What could it be? Tap the spots to explore. Then land!',
  facts: [
    {
      id: 'ceres-salt',
      title: 'Bright spots',
      // On the rim, so it does not cover the salt.
      lat: 27,
      lon: -126,
      level: 'known',
      text: 'These bright spots are salt! Salty water came up from deep inside. The water dried up, and the salt stayed here.',
      source: 'https://www.jpl.nasa.gov/news/mystery-solved-bright-areas-on-ceres-come-from-salty-water-below/',
    },
    {
      id: 'ceres-mountain',
      title: 'Lonely mountain',
      lat: -10.5,
      lon: -44,
      level: 'think',
      text: 'This lonely mountain could be an ice volcano! It may have squeezed out cold, salty mud, not hot lava.',
      source:
        'https://www.nasa.gov/missions/nasa-discovers-lonely-mountain-on-ceres-likely-a-salty-mud-cryovolcano/',
    },
    {
      id: 'ceres-size',
      title: 'Dwarf planet',
      lat: -11,
      lon: 124,
      level: 'known',
      text: 'Ceres is the biggest thing in the whole asteroid belt. It is a dwarf planet, just like Pluto!',
      source: 'https://science.nasa.gov/mission/dawn/science/ceres/',
    },
    {
      id: 'ceres-ice',
      title: 'Hidden ice',
      lat: 76,
      lon: -60,
      level: 'known',
      text: 'The Sun never shines inside some craters up here. They are so cold that ice can hide there!',
      source: 'https://www.jpl.nasa.gov/news/where-is-the-ice-on-ceres-new-nasa-dawn-findings/',
    },
    {
      id: 'ceres-life',
      title: 'Could anything live here?',
      lat: -46,
      lon: -111,
      level: 'think',
      text: 'Tiny living things could have lived inside Ceres once, because it has water. Nobody has found any yet!',
      source: 'https://science.nasa.gov/dwarf-planets/ceres/facts/',
    },
  ],
  world: {
    // An astronaut there weighs 3% of what they weigh on Earth: https://science.nasa.gov/mission/dawn/faq/
    weight: 0.029,
    air: false,
    ground: '#7d7776',
    rock: '#4a4546',
    layers: ['#827b7a', '#6d6768', '#5b5659', '#4a474c'],
    cave: '#120f22',
    sky: 'space',
  },
  land: {
    gravity: 1.3,
    intro: 'The ground on Ceres is dark, and the salt is bright. Hold the button to slow down!',
    landed: 'You landed on a dwarf planet! Tap the astronaut to jump. You are super light here too!',
  },
  dig: {
    intro: 'Ceres has salty ice under the ground. Find all of it!',
    treasure: { ...ICE, name: 'salty ice', color: '#e2f6f4' },
    reward: 'iceFuel',
    rewardName: 'Ice fuel tank',
    steps: [
      'Melt the salty ice to make salty water.',
      'Take out the salt. Now the water is clean!',
      'Zap the water to make more ice fuel. Ceres has so much ice that rockets could fill up here one day!',
    ],
    source: 'https://science.nasa.gov/mission/dawn/science/ceres/',
  },
}
