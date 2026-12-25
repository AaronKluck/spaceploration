import type { FuelKind } from '../builder/rules'
import type { TruthLevel } from './truth'

/**
 * Everything the game says about each place. Data only: add a place here, give it a
 * world in src/world/worlds.ts, and the map, landing and digging games pick it up.
 */

export type PlaceId = 'moon' | 'mars'

/**
 * In the solar system, everything is real. Guesses must sound like guesses ("there could be...").
 * Made-up things start at the alien ruins, past the edge of what we know.
 */
export interface Fact {
  id: string
  title: string
  lat: number
  lon: number
  level: TruthLevel
  text: string
  /** Where it comes from. Required unless it is made up. */
  source?: string
}

export interface Place {
  id: PlaceId
  name: string
  /** How far a rocket must reach, in the same friendly units as `rangeOf`. */
  need: number
  /** What must be earned before the map lets him go. */
  requires?: FuelKind
  /** The longitude to show first. */
  face: number
  welcome: string
  facts: Fact[]
  land: {
    gravity: number
    parachute: boolean
    ground: string
    rock: string
    sky: 'space' | 'mars'
    intro: string
    landed: string
    /** How floaty a jump is, from real gravity. Earth would be 1. */
    weight: number
  }
  dig: {
    intro: string
    blocks: string[]
    dark: string
    reward: FuelKind
    rewardName: string
    steps: string[]
  }
}

export const places: Record<PlaceId, Place> = {
  moon: {
    id: 'moon',
    name: 'The Moon',
    need: 2.6,
    face: 0,
    welcome: 'You made it to the Moon! Tap the spots to explore. Then land!',
    facts: [
      {
        id: 'moon-craters',
        title: 'Tycho crater',
        lat: -43,
        lon: -11,
        level: 'known',
        text: 'Crash! Space rocks smashed into the Moon and made all these craters.',
        source: 'https://science.nasa.gov/moon/facts/',
      },
      {
        id: 'moon-apollo',
        title: 'First footprints',
        lat: 0.7,
        lon: 23.5,
        level: 'known',
        text: 'The first people landed here in 1969. Their footprints are still there! The Moon has no wind to blow them away.',
        source: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_11_30th.html',
      },
      {
        id: 'moon-lava',
        title: 'Dark patches',
        lat: 33,
        lon: -16,
        level: 'known',
        text: 'The dark patches used to be hot lava. Long, long ago, it filled up giant holes.',
        source: 'https://science.nasa.gov/moon/facts/',
      },
      {
        id: 'moon-birth',
        title: 'Where did it come from?',
        lat: 5,
        lon: 62,
        level: 'think',
        text: 'A world as big as Mars may have crashed into Earth. The pieces could have become the Moon!',
        source: 'https://science.nasa.gov/moon/formation/',
      },
      {
        id: 'moon-ice',
        title: 'Dark craters',
        lat: -82,
        lon: 20,
        level: 'known',
        text: 'Some craters down here never see the Sun. They are freezing cold, and there is ice inside!',
        source: 'https://www.jpl.nasa.gov/news/ice-confirmed-at-the-moons-poles/',
      },
    ],
    land: {
      gravity: 1.6,
      parachute: false,
      ground: '#a9a8a5',
      rock: '#737276',
      sky: 'space',
      intro: 'Hold the button to fire your rocket and slow down. Land gently!',
      landed: 'Perfect landing! Tap the astronaut to jump. On the Moon, you can jump super high!',
      weight: 1 / 6,
    },
    dig: {
      intro: 'There is real ice hiding on the Moon! Tap the blocks to dig. Frosty blue blocks mean ice is close.',
      blocks: ['#b9bac4', '#a5a8b4', '#9498a8', '#868a9c'],
      dark: '#17142f',
      reward: 'iceFuel',
      rewardName: 'Ice fuel tank',
      steps: [
        'Melt the ice to make water.',
        'Zap the water. It splits into hydrogen and oxygen!',
        'Hydrogen is great rocket fuel. It is light, so you can go farther!',
      ],
    },
  },
  mars: {
    id: 'mars',
    name: 'Mars',
    need: 4.4,
    face: -95,
    requires: 'iceFuel',
    welcome: 'Welcome to Mars, the red planet! Tap the spots to explore. Then land!',
    facts: [
      {
        id: 'mars-olympus',
        title: 'Olympus Mons',
        lat: 19,
        lon: -134,
        level: 'known',
        text: 'This is the biggest volcano of all the planets. It makes Mount Everest look small!',
        source: 'https://science.nasa.gov/mars/facts/',
      },
      {
        id: 'mars-canyon',
        title: 'Giant canyon',
        lat: -10,
        lon: -68,
        level: 'known',
        text: 'This canyon is so long it would stretch from California all the way to New York!',
        source: 'https://science.nasa.gov/mars/facts/',
      },
      {
        id: 'mars-rover',
        title: 'Perseverance rover',
        lat: 18.4,
        lon: 77.6,
        level: 'known',
        text: 'A robot named Perseverance came here to look for signs of tiny living things from long ago. This crater used to be a lake!',
        source: 'https://science.nasa.gov/mission/mars-2020-perseverance/',
      },
      {
        id: 'mars-ocean',
        title: 'Missing ocean',
        lat: 48,
        lon: -30,
        level: 'think',
        text: 'There could have been a big ocean here, long, long ago. Now it is all dry.',
        source:
          'https://www.nasa.gov/news-release/nasa-research-suggests-mars-once-had-more-water-than-earths-arctic-ocean/',
      },
      {
        id: 'mars-ice',
        title: 'Frozen air',
        lat: -80,
        lon: 15,
        level: 'known',
        text: 'It gets so cold here that some of the air freezes! It turns into dry ice.',
        source: 'https://www.jpl.nasa.gov/images/pia21216-the-coolest-landscape-on-mars-or-earth/',
      },
    ],
    land: {
      gravity: 2.6,
      parachute: true,
      ground: '#db7040',
      rock: '#a04a30',
      sky: 'mars',
      intro: 'Mars has thin air. First, open your parachute when the bar is green!',
      landed: 'You landed on Mars! Tap the astronaut to jump.',
      weight: 0.38,
    },
    dig: {
      intro: 'Mars has ice under the ground too! Find all the ice.',
      blocks: ['#e27a45', '#cf6238', '#b95030', '#9c3f26'],
      dark: '#2c1024',
      reward: 'marsFuel',
      rewardName: 'Mars fuel tank',
      steps: [
        'Melt the ice to make water.',
        'Mix it with gas from the Mars air.',
        'Now you have methane! You can make fuel for the trip home, right here on Mars.',
      ],
    },
  },
}

export const DIG_SOURCES: Record<PlaceId, string> = {
  moon: 'https://ntrs.nasa.gov/citations/20205008303',
  mars: 'https://www.nasa.gov/directorates/stmd/space-tech-research-grants/producing-methane-and-oxygen-on-mars-using-proton-conducting-ceramics/',
}
