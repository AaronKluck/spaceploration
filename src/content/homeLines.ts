import type { Line } from '../narration/narrator'

const heart = (id: string, text: string): Line => ({ id: `home-${id}`, text })
const ship = (id: string, text: string): Line => ({ id: `ship-home-${id}`, text, by: 'ship' })

/**
 * What is said on the flight home. Heart only says what is known, checked on 2026-12-29:
 * How far away the stars are is in their own files, and light takes one year for each light-year.
 * Mammoths lived until about 10,000 years ago, and a few even longer: https://www.nhm.ac.uk/discover/last-mammoths.html
 * Betelgeuse is easy to find: https://science.nasa.gov/universe/what-is-betelgeuse-inside-the-strange-volatile-star/
 */
export const HOME_LINES = {
  go: ship('go', 'Time to fly home, captain! But first, one time around the black hole. Wheee!'),
  bye: ship('bye', 'Bye-bye, black hole! Warp drive on!'),
  crab: ship('crab', 'Bye, Crab! Keep on blinking!'),
  betelgeuse: ship('betelgeuse', 'Bye, Betelgeuse, you giant!'),
  kepler16: ship('kepler16', 'Bye, Kepler-16! Bye, both suns!'),
  cancri: ship('cancri', 'Bye, 55 Cancri! Ouch, hot!'),
  trappist1: ship('trappist1', 'Bye, TRAPPIST-1! Bye bye bye bye bye bye bye!'),
  alphaCentauri: ship('alphaCentauri', 'Bye, Alpha Centauri! Almost home!'),
  sun: ship('sun', 'There it is! Our own Sun!'),
  earth: heart('earth', 'And there is Earth! Welcome home, captain!'),
  night: ship('night', 'What a clear night! Look, your jars still glow. Tap the button, and find your stars!'),
  there: heart('there', 'There they are! You have been to all of these places.'),
  old: heart('old', 'Their light flies for a very long time to get here. The light from Alpha Centauri takes more than four years!'),
  mammoths: heart('mammoths', 'And the light from around the black hole takes twenty-seven thousand years. When it left, mammoths still walked on Earth!'),
  back: heart('back', 'So when you look up at night, you look back in time!'),
  find: heart('find', 'You can find Betelgeuse yourself, on a winter evening. For most of the others, you need a telescope.'),
  puzzles: ship('puzzles', 'And captain? All the puzzles are still there, at every planet and every star. You can go back any time!'),
  two: ship('two', 'See the little stars under the names? Go back to a puzzle, and pick two stars. That one is trickier!'),
  three: ship('three', 'And then three stars! That one is super tricky. Can you win them all?'),
} satisfies Record<string, Line>
