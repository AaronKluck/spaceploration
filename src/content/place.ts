import type { FuelKind } from '../builder/rules'
import type { TruthLevel } from './truth'

/**
 * What every place must supply: how it looks, what is true about it, and what each minigame needs.
 * Minigames read this and never ask which planet they are on, so a new place works in all of them.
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
  world: World
  land: {
    /** How hard the lander is pulled down. Tuned for fun, so it is not the real number. */
    gravity: number
    /** How many rock ledges are in the way, from 1 (easy) to 3. Leave it out for 2. */
    ledges?: number
    intro: string
    landed: string
  }
  dig: {
    intro: string
    treasure: Treasure
    /** What makes digging here special. More twists also mean more treasure and fewer lights. Leave it out for a plain dig. */
    twists?: DigTwist[]
    reward: FuelKind
    rewardName: string
    /** How the treasure becomes the reward. */
    steps: string[]
    source: string
  }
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
  sky: 'space' | 'mars'
  /** Color of the air far away. Leave it out where there is no air. */
  haze?: string
  earthInSky?: boolean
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

export const ICE: Treasure = { name: 'ice', color: '#8fe6f2', glow: '#1a8fb0', clue: '#9fe4f7' }
