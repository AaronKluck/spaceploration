import type { PartKind } from '../builder/rules'
import { alphaCentauri } from './alphaCentauri'
import type { Prize, Told } from './place'

/**
 * Stops at other stars. Each one is plain data in a file of its own, like alphaCentauri.ts. The screens in src/galaxy/
 * read it and never ask which stop they are at.
 */

export type StopId = 'alphaCentauri'

/** Something real there: a star, a planet, or a planet that is only a maybe. */
export interface Thing {
  id: string
  name: string
  look: Look
  /** Where it is on a wide screen, and on a tall one. About 14 by 7 and 7 by 12 fit. */
  at: { wide: [number, number]; tall: [number, number] }
  /** How big it looks. Nothing here is to scale, and the screen says so. */
  size: number
  /** It goes around another thing: how far away, and how many seconds one trip takes. */
  around?: { id: string; far: number; seconds: number }
  /** What we know comes first, and then what scientists think. */
  facts: StarFact[]
}

export type Look =
  /** Its color, from the darkest spots to the brightest. */
  | { kind: 'star'; colors: [string, string, string] }
  /** Nobody has seen it, so it is only a gray ball with lines, like an empty map. */
  | { kind: 'unseen' }
  /** Nobody is sure that it is there. */
  | { kind: 'maybe' }

/** Never made up. What we know about other stars changes quickly, so it says when somebody last looked. */
export interface StarFact extends Told {
  level: 'known' | 'think'
  source: string
  /** Year, month and day. Look again about once a year. */
  checked: string
  /** The star flares up while he hears this one. */
  flare?: true
}

/** A frame to cover before the flare comes. */
export interface Cover {
  /** The most squares across and down. */
  size: { wide: number; tall: number }
  /** Pieces it takes, and pieces too many. */
  pieces: number
  extra?: number
  /** He also turns the pieces. */
  turning?: boolean
  /** Plants that need light, so that a clear square has to go right above each one. */
  plants?: number
  /** The most ways to win it. */
  ways: number
}

/** Cover a frame before a flare gets through. */
export interface ShelterRules extends Prize {
  kind: 'shelter'
  /** One frame after another, for every star. */
  levels: Cover[][]
}

/** Something in the made-up world. Every invented thing hangs on something real, and he hears that part first. */
export interface MadeUp {
  /** Also names its model in the made-up world, such as src/galaxy/garden.ts. */
  id: string
  name: string
  real: StarFact
  /** Said by the warp ship. */
  pretend: string
}

/** How a painted planet looks. Each one is a model in src/galaxy/paintedPlanets.ts. */
export type PaintedLook = 'ringed' | 'lava' | 'eyeball'

/** A planet that nobody has seen, the way the warp ship imagines it. */
export interface PaintedPlanet {
  /** The same as the real thing's. */
  id: string
  look: PaintedLook
  guesses: Guess[]
}

/** It could be like this. Every guess comes from an idea that scientists really have. */
export interface Guess {
  id: string
  title: string
  /** Said by the warp ship. It starts with "What if", so that it never sounds like something we know. */
  text: string
  /** Heart tells him this if he asks "Could it be?". */
  idea: StarFact
  /** The star flares up while he hears this one. */
  flare?: true
}

/** Is this real, or did we make it up? He can't lose anything here. */
export interface SortCard {
  id: string
  /** Heart asks, so she never claims anything made up. */
  question: string
  isReal: boolean
  /** Fits after a right answer and after a wrong one. */
  answer: string
}

/** What could be there, behind the pink curtain: first the planets, and then a world on one of them. */
export interface Imagined {
  /** The name of the painted planets, and what the ship says when the curtain opens and when he has seen them all. */
  painted: string
  paint: string
  seenPlanets: string
  /** One for every planet that nobody has seen. */
  planets: PaintedPlanet[]
  /** Where the ship floats beside them, on a wide screen and on a tall one. */
  ship: { wide: [number, number]; tall: [number, number] }
  /** The planet with the world on it, and the words on the button that goes there. */
  on: string
  visit: string
  name: string
  /** Said by the warp ship: when he gets to that world, and when he has seen everything. */
  hello: string
  seenAll: string
  things: MadeUp[]
  /** The words on the button to the puzzle. */
  call: string
  puzzle: ShelterRules
  /** What the ship says when it hands him the prize. */
  gift: string
  cards: SortCard[]
}

export interface Stop {
  id: StopId
  name: string
  /** How long light takes from there to us, in years. */
  lightYears: number
  /** Which way it is from our Sun, in degrees: around the galaxy from its middle (galactic longitude), and up or down (latitude). */
  direction: { around: number; up: number }
  /** Prizes he needs besides the warp drive. */
  requires?: PartKind[]
  /** What Heart says when he arrives, and when he has seen everything real. */
  welcome: string
  seenAll: string
  things: Thing[]
  imagined: Imagined
}

export const stops = { alphaCentauri } satisfies Record<StopId, Stop>
