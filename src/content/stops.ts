import type { PartKind } from '../builder/rules'
import type { Station } from '../minigames/echoDeal'
import type { Deck } from '../minigames/lighthouseBoard'
import { alphaCentauri } from './alphaCentauri'
import { betelgeuse } from './betelgeuse'
import { cancri } from './cancri'
import { crab } from './crab'
import { kepler16 } from './kepler16'
import type { Prize, SideDig, Told } from './place'
import { sagittariusA } from './sagittariusA'
import { trappist1 } from './trappist1'

/**
 * Stops at other stars. Each one is plain data in a file of its own, like alphaCentauri.ts. The screens in src/galaxy/
 * read it and never ask which stop they are at.
 */

export type StopId = 'alphaCentauri' | 'trappist1' | 'cancri' | 'kepler16' | 'betelgeuse' | 'crab' | 'sagittariusA'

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
  /** Its color, from the darkest spots to the brightest. A few are not round balls of fire, and have a model of their own. */
  | { kind: 'star'; colors: [string, string, string]; model?: 'pulsar' | 'cloud' | 'blackHole' }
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
  /** He also turns them, and flips them over. */
  flipping?: boolean
  /** Plants that need light, so that a clear square has to go right behind each one. That is a clue, and makes it easier. */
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

/** One song for the planet drums: which planets pass in front of the star, and when? */
export interface DrumSong {
  /** How many planets are playing, and how many more he has to leave out. A song for one planet is always the triangle, to learn how it works. */
  play: number
  extra?: number
  /** Two planets pass at the same time somewhere. */
  twice?: boolean
  /** Every planet that fits is in the right place, so he never has to take one back. There are no such songs for three planets. */
  gentle?: boolean
  /** Beats that a flare hides, so nobody can see how dark it gets there. */
  hidden?: number
  /** One circle is no planet at all, but only a dark spot on the star. */
  spot?: boolean
  /** How often it works on one try, at least, to turn any planet until it fits, from 0 to 1. */
  fair?: number
  /** How often someone may get it right on one try who looks one step ahead, from 0 to 1. */
  luck?: number
}

/** Find out which planets pass in front of the star, and when. */
export interface DrumRules extends Prize {
  kind: 'drums'
  /** One song after another, for every star. */
  levels: DrumSong[][]
}

/** Stones in a lava sea. Each one sinks when he hops off. */
export interface Field {
  /** The most stones across and down. */
  size: { wide: number; tall: number }
  /** All of them, without the big one that is home. */
  stones: number
  /** Little ones to pick up on the way. */
  babies: number
  /** Stones that hold him twice, and jets that throw him one stone on. */
  thick?: number
  jets?: number
  /** Going to the nearest little one always works, if he stays away from the red crosses. */
  gentle?: true
  /** How often that has to work at least, and at most, from 0 to 1. */
  fair?: number
  luck?: number
}

/** Pick everybody up and get home over the sinking stones. */
export interface LavaRules extends Prize {
  kind: 'lava'
  /** One field after another, for every star. */
  levels: Field[][]
}

export type PieceKind = 'post' | 'wall' | 'stairs' | 'corner'

/** Something to build, so that its two shadows fill two pictures. */
export interface Tower {
  /** Squares across and down on the floor, and how high the walls are. */
  size: number
  tall: number
  /** The pieces it takes. */
  kinds: PieceKind[]
  /** Pieces too many. */
  extra?: number
  /** Squares with a puddle, where nothing can stand. */
  taken?: number
  /** The most ways to do it. */
  ways?: number
  /** At most how often the obvious way may work, from 0 to 1. */
  luck?: number
  /** False if every piece is the right way around already. */
  isTurned?: boolean
}

/** Build one thing whose shadows from two suns fill two pictures. */
export interface ShadowRules extends Prize {
  kind: 'shadows'
  /** One tower after another, for every star. */
  levels: Tower[][]
}

/** One star to squeeze, until everything in it is one piece. The kinds count from 1, hydrogen, to 6, iron. */
export interface Core {
  lanes: number
  /** How many pieces fit into a lane. */
  deep: number
  /** What is in it, and what it all becomes. */
  stuff: number[]
  goal: number
  /** Lumps of iron that are only in the way. */
  lumps?: number
  /** Pieces too many, which the star has to burp out. */
  burps?: number
  /** More heat than the best way takes, and the least heat that the best way has to take. */
  spare: number
  least?: number
  /** Nothing can be squeezed before he has moved something out of the way. */
  covered?: true
  /** Squeezing whatever he can always works, if he stays away from the red crosses. */
  gentle?: true
  /** How often someone may win who looks one step ahead, and who moves things anywhere, from 0 to 1. */
  luck?: number
  guess?: number
  /** Stars made in advance, because good ones for this take too long to find on a tablet. See `written` in furnaceDeal.ts. */
  made?: string[]
}

/** Squeeze light things into heavier ones before the star gets cold. */
export interface FurnaceRules extends Prize {
  kind: 'furnace'
  /** One star after another, for every star he plays for. */
  levels: Core[][]
}

/** A round deck to cross while a beam turns. */
export interface DeckRules {
  /** Rings around the pulsar, 3 or 4. */
  rings: number
  beams: 1 | 2
  /** Walls that stop the light, gaps that he can't cross, and walls that he can push. */
  walls: number
  gaps: number
  carts?: number
  /** Steps of the shortest way: at least, and at most. */
  steps: [number, number]
  /** Going toward the door always works, if he stays out of the light. */
  gentle?: true
  /** How often that has to work at least, and at most, from 0 to 1. */
  fair?: number
  luck?: number
}

/** Cross the deck behind the walls, while the beam of a pulsar turns one notch with every step. */
export interface LighthouseRules extends Prize {
  kind: 'lighthouse'
  /** One deck after another, for every star. Each is made while he plays, or is one of these decks. */
  levels: (DeckRules | Deck[])[][]
}

/** Walk to the crystal with the help of his own echoes. */
export interface EchoRules extends Prize {
  kind: 'echo'
  /** One station after another, for every star. Always all of `ECHO_LEVELS`, because their boards are picked ahead of time. */
  levels: Station[][]
}

/** Something in the made-up world. Every invented thing hangs on something real, and he hears that part first. */
export interface MadeUp {
  /** Also names its model in the made-up world, such as src/galaxy/shore.ts. */
  id: string
  name: string
  real: StarFact
  /** Said by the warp ship. */
  pretend: string
}

/** How a painted planet looks. Each one is a model in src/galaxy/paintedPlanets.ts. */
export type PaintedLook = 'balloons' | 'magnet' | 'eyeball' | 'lava' | 'caught' | 'mushballs' | 'cooker' | 'shadow' | 'flip' | 'forest' | 'lights' | 'bulge' | 'airsnow' | 'pearl' | 'post' | 'diamond' | 'station'

/** A planet that nobody has seen, the way the warp ship imagines it. */
export interface PaintedPlanet {
  /** The same as the real thing's. */
  id: string
  look: PaintedLook
  wonders: Wonder[]
}

/** Something about an imagined planet. Every one comes from an idea that scientists really have. */
export interface Wonder {
  id: string
  title: string
  /** Said by the warp ship, as if it were so. The pink edge and the ship's voice say that it is imagined, so the words don't have to. */
  text: string
  /** Heart tells him this if he asks "Could it be?". */
  idea: StarFact
  /** What happens while he hears this one: the star flares up, or the planet zaps it and it flares back. */
  show?: 'flare' | 'zap'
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

/** The warp ship says the `intro`. The `steps` are real, and Heart tells them. */
export type StarDig = SideDig & Required<Pick<SideDig, 'world' | 'level'>>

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
  puzzle: ShelterRules | LavaRules | DrumRules | ShadowRules | FurnaceRules | LighthouseRules | EchoRules
  /** Something to dig for there, with the wildest twists. Only where a real, solid planet is known: not in clouds, and not on a station. */
  dig?: StarDig
  /** What the ship says when it hands him the prize. */
  gift: string
  /**
   * Sorting what is real from what is made up. Only for Alpha Centauri, where he learns the difference. Without them, the
   * screens also stop saying it on every card: the pink edge and the ship's voice are enough.
   */
  cards?: SortCard[]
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
  /** How much fits on a wide screen, across and up, for a stop with only a few things close together. */
  room?: [wide: number, tall: number]
  /** What is all around, if it is not only dark space. */
  sky?: 'crab'
  things: Thing[]
  imagined: Imagined
  /** Something to watch, once he has won the jar: the button that starts it the first time, and the one to see it again. */
  finale?: { surprise: string; again: string }
}

export const stops = { alphaCentauri, trappist1, cancri, kepler16, betelgeuse, crab, sagittariusA } satisfies Record<StopId, Stop>

/** Everything at a stop that is not made up: what is really there, and what scientists think about the made-up things. */
export function factsAt({ things, imagined }: Stop): StarFact[] {
  const ideas = imagined.planets.flatMap(({ wonders }) => wonders.map(({ idea }) => idea))
  return [...things.flatMap(({ facts }) => facts), ...ideas, ...imagined.things.map(({ real }) => real)]
}
