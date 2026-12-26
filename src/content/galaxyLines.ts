import type { Line } from '../narration/narrator'
import type { Stop } from './stops'

const line = (id: string, text: string): Line => ({ id, text })
/** The warp ship says silly and made-up things, and never anything that sounds like a fact. */
const ship = (id: string, text: string): Line => ({ id: `ship-${id}`, text, by: 'ship' })

/** What Heart says about the stars. Only what is real. */
export const GALAXY_LINES = {
  first: line('galaxy-first', 'Look, these are stars, and every one is like a far-away sun! The nearest one to our Sun is Alpha Centauri. Tap it, and let’s go!'),
  again: line('galaxy-again', 'Where do you want to go? Tap a star!'),
  // Our Sun and all its planets together are less than a thousandth of the way.
  sun: line('galaxy-sun', 'That is our Sun, and we live right beside it! From here, Earth and all the planets are much too tiny to see.'),
  // At the speed of Voyager 1, about 17 kilometers per second, 4.24 light-years take about 75,000 years. Our own calculation from
  // https://science.nasa.gov/mission/voyager/voyager-1/voyager-1-what-is-a-light-day/
  near: line('galaxy-near', 'All our planets fit inside this map. Now zoom out, and look for the next star!'),
  far: line('galaxy-far', 'Wow! Now our Sun and all its planets are just one dot. Light is the fastest thing there is, and even light takes more than four years to get from there to here!'),
  later: line('galaxy-later', 'That star is still too far away. More stars are coming!'),
} satisfies Record<string, Line>

/** The voice is only a stand-in until the user has picked one. */
export const SHIP_LINES = {
  hello: ship('hello', 'Hello, captain! I am your warp ship! I am made up, but I am very, very fast. Hee hee!'),
  go: ship('go', 'Warp drive on! Hold on to your socks!'),
  there: ship('there', 'Ta-da! That tickled my engines!'),
  poke: ship('poke', 'Hee hee! That tickles!'),
} satisfies Record<string, Line>

export const welcomeLine = ({ id, welcome }: Stop): Line => line(`stop-${id}`, welcome)
export const seenAllLine = ({ id, seenAll }: Stop): Line => line(`stop-${id}-all`, seenAll)

/** Everything Heart says at a stop. */
export const stopLines = (stop: Stop): Line[] => [welcomeLine(stop), seenAllLine(stop), ...stop.things.flatMap(({ facts }) => facts.map(({ id, text, level }) => ({ id, text, level })))]
