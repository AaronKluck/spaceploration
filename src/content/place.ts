import type { PartKind } from '../builder/rules'
import type { TruthLevel } from './truth'

/**
 * What every place must supply: how it looks, what is true about it, and what each minigame needs.
 * Minigames read this and never ask which planet they are on, so a new place works in all of them.
 */

export type PlaceId = 'moon' | 'mars' | 'vesta' | 'ceres'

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

export interface Place {
  id: PlaceId
  name: string
  /** How far a rocket must reach, in the same friendly units as `rangeOf`. */
  need: number
  /** What must be earned before the map lets him go. */
  requires?: PartKind
  /** The longitude to show first. */
  face: number
  welcome: string
  facts: Fact[]
  world: World
  land: {
    /** How hard the lander is pulled down. Tuned for fun, so it is not the real number. */
    gravity: number
    intro: string
    landed: string
  }
  dig: {
    intro: string
    treasure: Treasure
    reward: PartKind
    rewardName: string
    /** How the treasure becomes the reward. */
    steps: string[]
    source: string
  }
}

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
  /** Blocks near the treasure turn this color. */
  clue: string
}

/** The ion engine is not a rocket part yet. Once it is in PartKind, write 'ionEngine' in vesta.ts and delete this. */
export const ION_ENGINE = 'ionEngine' as string as PartKind

/** Earned on Ceres. It is not a rocket part: rockets to places that require it fill up on Ceres and leave from there. */
export const FUEL_STOP = 'fuelStop' as string as PartKind

export const ICE: Treasure = { name: 'ice', color: '#8fe6f2', glow: '#1a8fb0', clue: '#9fe4f7' }
