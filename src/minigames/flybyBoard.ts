/** Where the probe and the moons are at every stop, and what the camera can see from there. No 3D in here, so it can be tested on its own. */

export const MOONS = ['charon', 'styx', 'nix', 'kerberos', 'hydra'] as const
export type MoonName = (typeof MOONS)[number]
/** Something he wants a picture of. Pluto only counts with its heart in the picture. */
export type Wish = MoonName | 'heart'
export const WISHES: readonly Wish[] = [...MOONS, 'heart']

/**
 * How long each moon takes to go around once, in days, and in the real order from Pluto. How far and how big they are is
 * squeezed, so that they all fit on the screen and he can see them.
 * https://nssdc.gsfc.nasa.gov/planetary/factsheet/plutofact.html
 */
export const ORBITS: Record<MoonName, { days: number; far: number; size: number }> = {
  charon: { days: 6.387, far: 2.35, size: 0.5 },
  styx: { days: 20.162, far: 3.15, size: 0.2 },
  nix: { days: 24.855, far: 3.85, size: 0.27 },
  kerberos: { days: 32.168, far: 4.55, size: 0.2 },
  hydra: { days: 38.202, far: 5.25, size: 0.27 },
}
export const PLUTO_SIZE = 1

/** On the board: along the probe's path, and across it. Pluto is in the middle. */
export interface Spot {
  x: number
  y: number
}

export interface Board {
  /** Where each moon is at the first stop, in degrees. */
  start: Record<MoonName, number>
  /** How many places along the way the probe can take a picture from. */
  stops: number
  /** How far the camera turns from one stop to the next, in degrees. */
  turn: number
  /** What he needs pictures of. */
  wishes: readonly Wish[]
  /** How many pictures he can take. With fewer than wishes, two of them must fit in one. */
  film: number
}

/** The probe flies past this far from Pluto, inside all the orbits, as New Horizons did. */
export const PATH_Y = -1.75
const PATH_REACH = 5.4
/** How far Charon moves from one stop to the next, in degrees. The others are slower. */
const CHARON_STEP = 45
/** The camera sees this far. */
export const SIGHT = 5.4
/** A picture shows this many degrees on each side of its middle. */
export const HALF_PICTURE = 11
/** The heart shows if it is turned toward the probe by at least this much. */
export const HEART_REACH = 75

const RAD = Math.PI / 180
const at = (degrees: number, far: number): Spot => ({ x: Math.cos(degrees * RAD) * far, y: Math.sin(degrees * RAD) * far })

/** The stops are the same distance apart. In between, `stop` is a fraction. */
export const probeAt = ({ stops }: Board, stop: number): Spot => ({ x: -PATH_REACH + (2 * PATH_REACH * stop) / (stops - 1), y: PATH_Y })

export const moonAngle = ({ start }: Board, moon: MoonName, stop: number): number =>
  start[moon] + (stop * CHARON_STEP * ORBITS.charon.days) / ORBITS[moon].days

export const moonAt = (board: Board, moon: MoonName, stop: number): Spot => at(moonAngle(board, moon, stop), ORBITS[moon].far)

/** The heart is always on the side that Charon never sees: https://www.nasa.gov/solar-system/five-years-after-new-horizons-historic-flyby-here-are-10-cool-things-we-learned-about-pluto/ */
export const heartAngle = (board: Board, stop: number): number => moonAngle(board, 'charon', stop) + 180

export const spotOf = (board: Board, wish: Wish, stop: number): Spot => (wish === 'heart' ? { x: 0, y: 0 } : moonAt(board, wish, stop))

export const sizeOf = (wish: Wish): number => (wish === 'heart' ? PLUTO_SIZE : ORBITS[wish].size)

export const distance = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y)

/** The way from one spot to another, in degrees. */
export const bearing = (from: Spot, to: Spot): number => Math.atan2(to.y - from.y, to.x - from.x) / RAD

/** How many degrees apart two directions are. Never more than 180. */
export const apart = (a: number, b: number): number => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

/** Where the camera points for a picture of this, from this stop. */
export const aimAt = (board: Board, wish: Wish, stop: number): number => bearing(probeAt(board, stop), spotOf(board, wish, stop))

/** Why a picture does not work, no matter where the camera was before. */
export type Trouble = 'far' | 'hidden' | 'turned'

/** Pluto and Charon are big enough to hide things. */
const blockers = (board: Board, stop: number): { name: Wish; at: Spot; size: number }[] => [
  { name: 'heart', at: { x: 0, y: 0 }, size: PLUTO_SIZE },
  { name: 'charon', at: moonAt(board, 'charon', stop), size: ORBITS.charon.size },
]

/** How far the camera sees in this direction, until something big is in the way. */
export function sightAlong(board: Board, stop: number, direction: number): number {
  const probe = probeAt(board, stop)
  let far = SIGHT
  for (const { at: middle, size } of blockers(board, stop)) {
    const off = apart(bearing(probe, middle), direction)
    const away = distance(probe, middle)
    const miss = away * Math.sin(off * RAD)
    if (off < 90 && miss < size) far = Math.min(far, away * Math.cos(off * RAD) - Math.sqrt(size ** 2 - miss ** 2))
  }
  return far
}

export function troubleWith(board: Board, wish: Wish, stop: number): Trouble | undefined {
  const [probe, target] = [probeAt(board, stop), spotOf(board, wish, stop)]
  const away = distance(probe, target)
  if (away - (wish === 'heart' ? PLUTO_SIZE : 0) > SIGHT) return 'far'
  const direction = bearing(probe, target)
  const isHidden = blockers(board, stop).some((big) => big.name !== wish && distance(probe, big.at) < away && missedBy(probe, target, big.at) < big.size)
  if (isHidden) return 'hidden'
  if (wish === 'heart' && apart(heartAngle(board, stop), direction + 180) > HEART_REACH) return 'turned'
  return undefined
}

/** For every stop: whether the probe can see it from there. */
export const sightsOf = (board: Board, wish: Wish): boolean[] => Array.from({ length: board.stops }, (_, stop) => !troubleWith(board, wish, stop))

/** How far the line of sight stays away from something. */
function missedBy(from: Spot, to: Spot, thing: Spot): number {
  const off = apart(bearing(from, to), bearing(from, thing))
  return off < 90 ? distance(from, thing) * Math.sin(off * RAD) : Infinity
}

/** True if a small change could make it right or wrong. Boards like that look unfair. */
export function isTooClose(board: Board, wish: Wish, stop: number): boolean {
  const [probe, target] = [probeAt(board, stop), spotOf(board, wish, stop)]
  const away = distance(probe, target)
  if (Math.abs(away - (wish === 'heart' ? PLUTO_SIZE : 0) - SIGHT) < 0.22) return true
  if (away - (wish === 'heart' ? PLUTO_SIZE : 0) > SIGHT) return false
  const isEdge = blockers(board, stop).some((big) => big.name !== wish && distance(probe, big.at) < away && Math.abs(missedBy(probe, target, big.at) - big.size) < 0.2)
  return isEdge || (wish === 'heart' && Math.abs(apart(heartAngle(board, stop), aimAt(board, wish, stop) + 180) - HEART_REACH) < 8)
}
