/**
 * How a probe flies past a planet. Plain numbers and no 3D, so it can be tested on its own. The same shot always flies
 * the same way.
 *
 * The picture moves along with the planet. Seen from there, a real slingshot bends the path and nothing else: the speed
 * comes from the planet, which is racing around the Sun.
 * https://science.nasa.gov/learn/basics-of-space-flight/primer/
 */

export interface Point {
  x: number
  y: number
}

export interface Circle extends Point {
  r: number
}

/** One thing to do: throw a probe from here through the gate, without hitting a moon. The planet is always at 0, 0. */
export interface Level {
  from: Point
  gate: Circle
  moons: Circle[]
  /** Another ring. The gate only opens once he has flown through this one, with the same throw. */
  stop?: Circle
  /** Which way the moons go around the planet, and the gate with them: 1 is against the clock. They start when he lets go. */
  orbit?: 1 | -1
}

/** `angle` is in radians, and 0 is to the right. `power` goes from 0 to 1. */
export interface Shot {
  angle: number
  power: number
}

/** - `lost`: it left the picture. `around`: it keeps circling the planet and never gets anywhere. */
export type End = 'gate' | 'planet' | 'moon' | 'lost' | 'around'

export interface Flight {
  /** Where it is after every STEP seconds. */
  path: Point[]
  end: End
  /** The step at which it went through the first ring, if there is one. */
  stopAt?: number
}

/** The board he plays on reaches this far each way from the planet. */
export const BOARD = { x: 7.6, y: 5 }
/** A probe can come back from a bit outside the picture. */
const MARGIN = 1.6
export const PLANET = 1.5
/** How hard the planet pulls. Tuned for fun, but it gets weaker with distance just like real gravity. */
const PULL = 30
const SPEED = { soft: 2.4, hard: 3.8 }
export const STEP = 1 / 60
/** Small steps in between, because the pull changes quickly close to the planet. */
const FINE = 8
const LONGEST = 9

export const speedOf = (power: number): number => SPEED.soft + (SPEED.hard - SPEED.soft) * power

export const near = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)

/** Moons move as fast as gravity makes them, so the close ones are faster. In radians per second. */
const orbitSpeed = ({ orbit }: Level, { x, y }: Point): number => (orbit ?? 0) * Math.sqrt(PULL / Math.hypot(x, y) ** 3)

/** Where a moon or the gate is, some seconds after he let go. */
export function whereAt(level: Level, thing: Circle, seconds: number): Circle {
  return turned(thing, orbitSpeed(level, thing) * seconds)
}

function turned({ x, y, r }: Circle, angle: number): Circle {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return { x: x * cos - y * sin, y: x * sin + y * cos, r }
}

export function fly(level: Level, { angle, power }: Shot): Flight {
  const { from, stop } = level
  let { gate, moons } = level
  let stopAt: number | undefined
  const speed = speedOf(power)
  let { x, y } = from
  let [vx, vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed]
  const path: Point[] = [{ x, y }]
  const dt = STEP / FINE
  const steps = (LONGEST / STEP) * FINE
  for (let i = 1; i <= steps; i++) {
    const r = Math.sqrt(x * x + y * y)
    const pull = (-PULL / (r * r * r)) * dt
    vx += x * pull
    vy += y * pull
    x += vx * dt
    y += vy * dt
    if (level.orbit && i % FINE === 0) {
      gate = whereAt(level, level.gate, i * dt)
      moons = level.moons.map((moon) => whereAt(level, moon, i * dt))
    }
    if (stop && stopAt === undefined && isIn(x, y, stop)) stopAt = path.length
    const end = endAt(x, y, stop && stopAt === undefined ? undefined : gate, moons)
    if (i % FINE === 0 || end) path.push({ x, y })
    if (end) return { path, end, stopAt }
  }
  return { path, end: 'around', stopAt }
}

const isIn = (x: number, y: number, c: Circle): boolean => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r

/** Without a gate, there is none that is open. */
function endAt(x: number, y: number, gate: Circle | undefined, moons: Circle[]): End | undefined {
  if (gate && isIn(x, y, gate)) return 'gate'
  if (x * x + y * y < PLANET * PLANET) return 'planet'
  for (const moon of moons) if (isIn(x, y, moon)) return 'moon'
  if (Math.abs(x) > BOARD.x + MARGIN || Math.abs(y) > BOARD.y + MARGIN) return 'lost'
}

/** Which ring he missed, and how: did gravity bend the path too much, or not enough? */
export interface Miss {
  ring: 'stop' | 'gate'
  how: 'tooMuch' | 'tooLittle'
}

/** He sees the same thing by looking at his last path. */
export function whyMissed(level: Level, flight: Flight): Miss {
  const ring = level.stop && flight.stopAt === undefined ? 'stop' : 'gate'
  const { step, where } = nearMiss(level, flight, ring)
  const [a, b] = flight.path.slice(step - 1, step + 1)
  const turned = across(flight.path[0], flight.path[1], { x: 0, y: 0 })
  // The path always curves toward the planet, so a ring on that side needs more of a curve.
  return { ring, how: across(a, b, where) * turned > 0 ? 'tooLittle' : 'tooMuch' }
}

/** When the path came closest to a ring, and where the ring was by then. */
export function nearMiss(level: Level, { path, stopAt = 0 }: Flight, ring: Miss['ring'] = 'gate'): { step: number; where: Circle } {
  const ringAt = (step: number): Circle => (ring === 'stop' ? level.stop! : whereAt(level, level.gate, step * STEP))
  let step = Math.max(1, stopAt)
  for (let i = step; i < path.length; i++) if (near(path[i], ringAt(i)) < near(path[step], ringAt(step))) step = i
  return { step, where: ringAt(step) }
}

/** Positive if `at` is on the left of the way from a to b, and negative if it is on the right. */
const across = (a: Point, b: Point, at: Point): number => (b.x - a.x) * (at.y - a.y) - (b.y - a.y) * (at.x - a.x)
