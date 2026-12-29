/** How something falls into a black hole, seen from both sides. Distances are in units of the hole's radius. */

/** How fast space itself falls there. At the edge, that is as fast as light. */
const river = (r: number): number => Math.sqrt(1 / r)

/** How fast the clock of something that falls there seems to go. Its light takes longer and longer to get out. */
export const seenClock = (r: number): number => 1 - river(r)

/** One step of the fall, as somebody far away sees it. It gets slower and never gets to the edge. */
export const seenStep = (r: number, dt: number): number => Math.max(1.0001, r - river(r) * seenClock(r) * dt)

/** Where the duck is by its own clock, from `start` to the edge. `part` goes from 0 to 1. Nothing special happens on the way. */
export const ownFall = (start: number, part: number): number => (start ** 1.5 + (1 - start ** 1.5) * part) ** (2 / 3)

/** From NASA's film of such a fall: this many seconds from the edge to the end, for a black hole as heavy as Sagittarius A*. */
export const LAST_SECONDS = 12.8

/** Where the duck is inside, with this many seconds left. */
export const insideAt = (seconds: number): number => (Math.max(0, seconds) / LAST_SECONDS) ** (2 / 3)
