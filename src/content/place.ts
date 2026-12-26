import type { Goal, PartKind } from '../builder/rules'
import type { WorldId } from '../world/worlds'
import type { TruthLevel } from './truth'

/**
 * What every place must supply: how it looks, what is true about it, and what each minigame needs.
 * Minigames read this and never ask which planet they are on, so a new place works in all of them.
 */

export type PlaceId =
  | 'moon'
  | 'mars'
  | 'vesta'
  | 'ceres'
  | 'venus'
  | 'mercury'
  | 'jupiter'
  | 'europa'
  | 'io'
  | 'ganymede'
  | 'callisto'
  | 'uranus'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'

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
  /** Makes this fact part of the photo mission. Without one, it is a spot to tap. */
  clue?: Clue
}

/** Something he must find on the globe by looking for it. It has to be easy to recognize there. */
export interface Clue {
  /** Says what to look for, never where to tap. */
  text: string
  /** A small line drawing of it, as an SVG path in a 100 by 100 box. */
  sketch: string
  /**
   * Pictures with their middle inside any of these areas count. `size` is in degrees, from middle to edge.
   * The frame shows about 21 degrees each way, so with less than 16, something small could be in the frame and not count.
   */
  where: { lat: number; lon: number; size: number }[]
}

/** What every place has: a globe, and true things to find on it. This is all there is to a planet with no ground. */
export interface Sight extends Goal {
  id: PlaceId
  name: string
  /** Everything he must earn before the map lets him go. */
  requires?: PartKind[]
  /** Worth a visit, but not on the way to anywhere. The map never sends him here. */
  sideTrip?: boolean
  /** For a moon: its planet. He goes there first, and then hops over without building another rocket. */
  moonOf?: PlaceId
  /** One of the worlds in the asteroid belt. The map shows the belt as one thing, until he taps it. */
  inBelt?: boolean
  /** The longitude to show first. */
  face: number
  welcome: string
  facts: Fact[]
  /** How he earns the prize here. */
  puzzle?: Puzzle
}

/** What every puzzle has: a prize at the end, and the story of how he gets it. */
export interface Prize {
  intro: string
  reward: PartKind
  rewardName: string
  /** How what he did becomes the reward. */
  steps: string[]
  source: string
  /**
   * What the puzzle is like for one star, two stars and three stars, each harder than the one before. One star already
   * earns the prize. Leave it out if there is only one way to play.
   */
  levels?: readonly unknown[]
}

export interface DigRules extends Prize {
  kind: 'dig'
  treasure: Treasure
  /** What makes digging here special. Leave it out for a plain dig. How hard it is depends on how far from Earth it is. */
  twists?: DigTwist[]
}

/** Bouncing sunlight to ice in a crater that is always dark. Only for worlds that really have such ice. */
export interface MirrorRules extends Prize {
  kind: 'mirrors'
  /** One crater after another, for every star. */
  levels: Crater[][]
}

/** What is on the floor of a dark crater. More pieces also mean more ice and more rocks. */
export interface Crater {
  /** Mirrors he can put down. He needs them all. */
  mirrors: number
  /** Mirrors that are frozen stuck, so he has to plan around them. */
  stuck?: number
  /** Half window, half mirror: they split the light into two beams, and each beam has its own ice. */
  halves?: number
}

/** Throw a probe past the planet, so that its gravity bends the path. For big planets made of gas. */
export interface SlingshotRules extends Prize {
  kind: 'slingshot'
  /** The moons that get in the way. */
  moons: WorldId[]
  /** The next world, seen far away through the last gate: its color, and the color of its ring. */
  onward: { ball: string; ring: string }
}

/** Plan a rover's whole way on a small map, and then watch it drive. */
export interface RoverRules extends Prize {
  kind: 'rover'
  /** What the rover brings back. It lies on top of the ground. */
  treasure: Treasure
}

/** Ride the wind in a balloon. Only the height is his to pick, and the lowest one is too hot to stay in for long. */
export interface BalloonRules extends Prize {
  kind: 'balloon'
  /** How many steps the wind blows in one stretch, at each height from the ground up. It never blows back. */
  winds: number[]
  /** The color of the air at each of those heights. */
  air: string[]
}

/** Turn a wheel full of diamonds, so that everything in it tumbles. For worlds where it could rain diamonds. */
export interface RollRules extends Prize {
  kind: 'roll'
  /** One wheel after another, for every star. */
  levels: Wheel[][]
}

/** What is in a wheel. */
export interface Wheel {
  /** How many squares fit across. */
  size: number
  /** The fewest turns that win it. */
  turns: number
  walls: number
  diamonds: number
  /** Holes so hot that diamonds are gone in a puff. */
  hot?: number
  /** Loose rocks, which he cannot do without. */
  rocks?: number
  /** A rock has to close a hot hole. */
  plug?: boolean
  /** Stinky bubbles. They float up when everything else falls down, and have a hole of their own. */
  bubbles?: number
}

/** Every kind of puzzle. Each has a screen in src/minigames/puzzles.ts and button words in src/content/puzzleWords.ts. */
export type Puzzle = DigRules | MirrorRules | SlingshotRules | RoverRules | BalloonRules | RollRules

/** A place with ground, where he can land. The puzzle comes after that. */
export interface Place extends Sight {
  world: World
  land: {
    /** How hard the lander is pulled down. Tuned for fun, so it is not the real number. */
    gravity: number
    intro: string
    landed: string
  }
  puzzle: Puzzle
}

/**
 * - `tough`: one layer of hard rock that takes two taps.
 * - `boom`: buried boom boxes that blow up everything around them, which saves battery.
 * - `gas`: blocks that drain the battery and blow dirt back into the holes. Dig around them. Only for places where gas
 *   really shoots out of the ground, or where scientists think it could.
 */
export type DigTwist = 'tough' | 'boom' | 'gas'

/** What a place is like to stand on. */
export interface World {
  /** How heavy he feels, from real gravity. Earth would be 1. */
  weight: number
  /** Enough air for a parachute. */
  air: boolean
  ground: string
  rock: string
  /** The soil from top to bottom, one color for each row of blocks. */
  layers: [string, string, string, string]
  /** The dark behind the blocks. */
  cave: string
  sky: 'space' | 'mars' | 'venus'
  /** Color of the air far away. Leave it out where there is no air. */
  haze?: string
  /** Another world to see from the ground, and how big it looks. Earth from the Moon is 5. */
  inSky?: { world: WorldId; size: number }
  /** Who climbs out after landing and helps dig. Leave it out for the astronaut. */
  explorer?: 'robot'
}

/** Something buried in the ground. */
export interface Treasure {
  /** Fits in "Dig for ...!" */
  name: string
  color: string
  glow: string
  /** The lights that count nearby treasure are this color. Pick a light one: they sit on a dark panel. */
  clue: string
}

/** Earned on Ceres. It is not a rocket part: rockets to places that require it fill up on Ceres and leave from there. */
export const FUEL_STOP = 'fuelStop' as string as PartKind

/**
 * Earned at Jupiter. It is not a rocket part either: trips to places that require it start with a swing around Jupiter,
 * the way the Voyagers got to Saturn.
 */
export const SLINGSHOT = 'slingshot' as string as PartKind

/** Earned on Jupiter's moons, just for fun. Nothing needs them yet. */
export const MELT_PROBE = 'meltProbe' as string as PartKind
export const SULFUR_BRICKS = 'sulfurBricks' as string as PartKind
export const ICE_RADAR = 'iceRadar' as string as PartKind
export const MOON_BASE = 'moonBase' as string as PartKind

/** Earned on Uranus's moons, just for fun too. */
export const JET_PACK = 'jetPack' as string as PartKind
export const SODA_MAKER = 'sodaMaker' as string as PartKind
export const TOOL_PRINTER = 'toolPrinter' as string as PartKind
export const QUAKE_LISTENER = 'quakeListener' as string as PartKind
export const WATER_TELESCOPE = 'waterTelescope' as string as PartKind

export const ICE: Treasure = { name: 'ice', color: '#8fe6f2', glow: '#1a8fb0', clue: '#9fe4f7' }
