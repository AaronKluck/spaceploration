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

export function fly({ from, gate, moons }: Level, { angle, power }: Shot): Flight {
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
    const end = endAt(x, y, gate, moons)
    if (i % FINE === 0 || end) path.push({ x, y })
    if (end) return { path, end }
  }
  return { path, end: 'around' }
}

const isIn = (x: number, y: number, c: Circle): boolean => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r

function endAt(x: number, y: number, gate: Circle, moons: Circle[]): End | undefined {
  if (isIn(x, y, gate)) return 'gate'
  if (x * x + y * y < PLANET * PLANET) return 'planet'
  for (const moon of moons) if (isIn(x, y, moon)) return 'moon'
  if (Math.abs(x) > BOARD.x + MARGIN || Math.abs(y) > BOARD.y + MARGIN) return 'lost'
}

/**
 * A path that missed the gate: did gravity bend it too much, or not enough? He sees the same thing by looking at his
 * last path.
 */
export function bend({ from, gate }: Level, { path }: Flight): 'tooMuch' | 'tooLittle' {
  const direct = path[1].x * from.y - path[1].y * from.x
  let i = 1
  for (let j = 1; j < path.length; j++) if (near(path[j], gate) < near(path[i], gate)) i = j
  const [a, b] = [path[i - 1], path[i]]
  const gateSide = (b.x - a.x) * (gate.y - a.y) - (b.y - a.y) * (gate.x - a.x)
  // The path always curves toward the planet, so a gate on that side needs more of a curve.
  return gateSide * direct < 0 ? 'tooLittle' : 'tooMuch'
}
