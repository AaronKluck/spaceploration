/** Where everything lies on the alien star map. No 3D in here, so it can be tested on its own. */
import { membersOf, type PlaceId } from '../content/places'
import { LINES } from './pieces'

export interface Point {
  x: number
  y: number
}

export type LinePlanet = (typeof LINES)[number]

/** The map is a round stone this big, with its middle at zero. */
export const STONE = 4
/** Where all the lines cross. It is not in the middle, or he would not need the lines to find it. */
export const CROSSING: Point = { x: 0.7, y: 0.45 }
/** No piece reaches closer to the crossing than this. */
const GAP = 1.1
const EDGE = 0.22
/** How close to the crossing he has to tap. */
const CLOSE = 0.62

/** Which way each line goes from the crossing to its planet, in degrees. */
const ANGLES: Record<LinePlanet, number> = { jupiter: 160, saturn: 65, uranus: 295, neptune: 200 }

/** One piece's place on its line. */
export interface Slot {
  moon: PlaceId
  planet: LinePlanet
  /** Which way its line goes, in radians, and how far from the crossing it begins and ends. */
  angle: number
  from: number
  to: number
}

export const pointAt = (angle: number, far: number): Point => ({ x: CROSSING.x + Math.cos(angle) * far, y: CROSSING.y + Math.sin(angle) * far })

/** How far it is from the crossing to a circle around the middle of the stone. */
function farTo(radius: number, angle: number): number {
  const along = CROSSING.x * Math.cos(angle) + CROSSING.y * Math.sin(angle)
  return Math.sqrt(along ** 2 + radius ** 2 - CROSSING.x ** 2 - CROSSING.y ** 2) - along
}

const angleOf = (planet: LinePlanet): number => (ANGLES[planet] * Math.PI) / 180

/** Just outside the stone, at the end of its line. */
export const planetAt = (planet: LinePlanet): Point => pointAt(angleOf(planet), farTo(STONE + 0.72, angleOf(planet)))

/** The pieces lie on both sides of the crossing, with more of them on the longer side. */
function slotsOf(planet: LinePlanet): Slot[] {
  const moons = membersOf(planet)
  const sides = [angleOf(planet), angleOf(planet) + Math.PI].sort((a, b) => farTo(STONE, b) - farTo(STONE, a))
  const half = Math.ceil(moons.length / 2)
  return [moons.slice(0, half), moons.slice(half)].flatMap((some, side) => row(planet, some, sides[side]))
}

function row(planet: LinePlanet, moons: PlaceId[], angle: number): Slot[] {
  const long = (farTo(STONE - EDGE, angle) - GAP) / moons.length
  return moons.map((moon, i) => ({ moon, planet, angle, from: GAP + i * long, to: GAP + (i + 1) * long }))
}

export const SLOTS: Slot[] = LINES.flatMap(slotsOf)

export const isCrossing = ({ x, y }: Point): boolean => Math.hypot(x - CROSSING.x, y - CROSSING.y) < CLOSE
