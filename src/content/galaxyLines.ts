import type { Line } from '../narration/narrator'
import type { Stop, StopId } from './stops'

const line = (id: string, text: string): Line => ({ id, text })
const jarLine = (id: StopId, name: string): Line => line(`galaxy-jar-${id}`, `That star is still too far away! First, win the jar of starlight at ${name}.`)
/** The warp ship says silly and made-up things, and never anything that sounds like a fact. */
export const ship = (id: string, text: string): Line => ({ id: `ship-${id}`, text, by: 'ship' })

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
  real: line('galaxy-real', 'Back to what is real! This is what people know so far.'),
} satisfies Record<string, Line>

/** When he taps a star that is still too far away: where to win the next jar of starlight. */
export const JAR_LINES: Record<Exclude<StopId, 'sagittariusA'>, Line> = {
  alphaCentauri: jarLine('alphaCentauri', 'Alpha Centauri'),
  trappist1: jarLine('trappist1', 'TRAPPIST-1'),
  cancri: jarLine('cancri', '55 Cancri'),
  kepler16: jarLine('kepler16', 'Kepler-16'),
  betelgeuse: jarLine('betelgeuse', 'Betelgeuse'),
  crab: jarLine('crab', 'the Crab pulsar'),
}

export const SHIP_LINES = {
  hello: ship('hello', 'Hello, captain! I am your warp ship! I am made up, but I am very, very fast. Hee hee!'),
  go: ship('go', 'Warp drive on! Hold on to your socks!'),
  there: ship('there', 'Ta-da! That tickled my engines!'),
  poke: ship('poke', 'Hee hee! That tickles!'),
} satisfies Record<string, Line>

/** The flare shelter is on the made-up shore, so the ship explains it. */
export const SHELTER_LINES = {
  steps: ship('shelter-steps', 'Look at the little suns! One lights up for each piece you put in, and goes out if you take it off. When all of them are on, the flare is here!'),
  turning: ship('shelter-turning', 'Now the pieces can turn, too. Tap a piece to turn it!'),
  flipping: ship('shelter-flipping', 'Now the pieces can flip over like pancakes! Keep tapping one. It turns around, and then it flips!'),
  extra: ship('shelter-extra', 'I was a bit silly, and I brought one piece too many. Which one don’t you need?'),
  plants: ship('shelter-plants', 'My puffletops need light! Put a clear window right behind each one.'),
  still: ship('shelter-still', 'This one can’t turn. Drag it into the frame!'),
  dark: ship('shelter-dark', 'Oh no, that puffletop is in the dark! It needs a clear window.'),
  burst: ship('shelter-burst', 'Whoosh! The flare came in through the holes, and the shell walkers had to hide! Take a piece off, and try it another way.'),
  gloomy: ship('shelter-gloomy', 'Here comes the flare! The shield is closed, but the puffletops had no light. Take a piece off, and try it another way.'),
  offer: ship('shelter-offer', 'Is this one tricky? Tap Help, and I will put a piece in for you!'),
  help: ship('shelter-help', 'I put a piece in for you! Can you do the rest?'),
  again: ship('shelter-again', 'All right, let’s take everything out and start this shield again!'),
  next: ship('shelter-next', 'The shield held! Look how the shell walkers dance! Come along, there is a trickier one!'),
} satisfies Record<string, Line>

/** After the first shield he ever finishes, only one of these. There are enough that none comes twice in a run. */
export const SHELTER_CHEERS = [
  ship('shelter-cheer-1', 'Not one hole! Hee hee!'),
  ship('shelter-cheer-2', 'Boing! The flare bounced right off!'),
  ship('shelter-cheer-3', 'Snug as a bug!'),
  ship('shelter-cheer-4', 'Ha! Take that, flare!'),
  ship('shelter-cheer-5', 'Wow, captain! You are good at this!'),
  ship('shelter-cheer-6', 'Wiggle, wiggle! Look at them dance!'),
]

/** When a flare gets in again. */
export const SHELTER_OOPS = [
  ship('shelter-oops-1', 'Whoosh! Right through the hole!'),
  ship('shelter-oops-2', 'Eek! Shells down, everybody!'),
  ship('shelter-oops-3', 'Oopsie! Still a hole!'),
  ship('shelter-oops-4', 'Yikes! That tickles!'),
]

/** Sorting the cards at the end of a stop. */
export const SORT_LINES = {
  intro: line('sort-intro', 'You saw real things, and made-up things. Can you tell which is which?'),
  done: ship('sort-done', 'Nobody can fool you, captain! Now I will take you anywhere you like!'),
} satisfies Record<string, Line>

export const welcomeLine = ({ id, welcome }: Stop): Line => line(`stop-${id}`, welcome)
export const seenAllLine = ({ id, seenAll }: Stop): Line => line(`stop-${id}-all`, seenAll)

/** Everything made up that is said at a stop, and the real things that go with it. */
export function imaginedLines({ id, imagined: { paint, planets, seenPlanets, hello, seenAll, things, puzzle, gift, cards = [] } }: Stop) {
  return {
    paint: ship(`${id}-paint`, paint),
    planets: planets.map(({ wonders }) => wonders.map((wonder) => ship(`${id}-${wonder.id}`, wonder.text))),
    seenPlanets: ship(`${id}-planets`, seenPlanets),
    hello: ship(`${id}-hello`, hello),
    seenAll: ship(`${id}-all`, seenAll),
    things: things.map(({ id: thing, real, pretend }) => ({ real: line(real.id, real.text), pretend: ship(`${id}-${thing}`, pretend) })),
    puzzle: ship(`${id}-puzzle`, puzzle.intro),
    steps: [...puzzle.steps.map((text, i) => line(`${puzzle.kind}-${id}-${i + 1}`, text)), ship(`${id}-gift`, gift)],
    cards: cards.map((card) => ({ question: line(`sort-${id}-${card.id}`, card.question), answer: line(`sort-${id}-${card.id}-answer`, card.answer) })),
  }
}

/** Everything said at a stop. */
export function stopLines(stop: Stop): Line[] {
  const { paint, planets, seenPlanets, hello, seenAll, things, puzzle, steps, cards } = imaginedLines(stop)
  const facts = stop.things.flatMap((thing) => thing.facts.map(({ id, text }) => line(id, text)))
  const ideas = stop.imagined.planets.flatMap(({ wonders }) => wonders.map(({ idea }) => line(idea.id, idea.text)))
  return [welcomeLine(stop), seenAllLine(stop), ...facts, ...ideas, paint, ...planets.flat(), seenPlanets, hello, seenAll, ...things.flatMap(({ real, pretend }) => [real, pretend]), puzzle, ...steps, ...cards.flatMap(({ question, answer }) => [question, answer])]
}
