/** What pulls on what, on a star map. No 3D in here. */

export interface Point {
  x: number
  y: number
}

/** Half as wide and half as tall as the map. */
export const MAP = { x: 6, y: 3.6 }

/** A ball of ice. It should be at `home`, but the closest world tugged it out, to `now`. */
export interface Ice {
  home: Point
  now: Point
  /** What tugged it: a hidden world, or the big planet that he can see. */
  by: 'hidden' | 'planet'
  /** It was tugged last night, when the hidden world was somewhere else. */
  before?: boolean
  /** A probe that he dropped himself. */
  probe?: boolean
}

export interface Sky {
  ice: Ice[]
  /** Where he has to look. */
  hidden: Point
  /** Where the hidden world was last night and is tonight. Leave it out if it stays where it is. */
  path?: { before: Point; now: Point }
  /** A big planet he can see. It tugs too. */
  planet?: Point
}

/** Balls that show where the hidden world is, or was. */
export const right = (ice: Ice[]): Ice[] => ice.filter((b) => b.by === 'hidden')

/** A straight line, from a ring through its ball of ice and on to the edge of the map. */
export interface Line {
  from: Point
  angle: number
  /** It stops after this much. */
  long?: number
}

export const far = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
export const angleTo = (from: Point, to: Point): number => Math.atan2(to.y - from.y, to.x - from.x)
export const along = ({ from, angle }: Line, by: number): Point => ({ x: from.x + Math.cos(angle) * by, y: from.y + Math.sin(angle) * by })
export const onMap = ({ x, y }: Point, edge = 0): boolean => Math.abs(x) <= MAP.x - edge && Math.abs(y) <= MAP.y - edge

/** The smaller angle between two directions, from 0 to half a turn. */
export function between(a: number, b: number): number {
  const turn = Math.abs(a - b) % (Math.PI * 2)
  return Math.min(turn, Math.PI * 2 - turn)
}

/** How far a tug moves a ball of ice. Close worlds pull harder, as in real life, but here he can always see which way it went. */
const shift = (away: number): number => Math.min(1.25, Math.max(0.68, 1.45 - away * 0.11), away * 0.7)

/** Where the world is that tugs tonight. */
export const tugsTonight = ({ hidden, path }: Sky): Point => path?.now ?? hidden

/** The closest world pulls the hardest, so that one decides. */
export function tug(home: Point, hidden: Point, planet?: Point): Ice {
  const by = planet && far(home, planet) < far(home, hidden) ? 'planet' : 'hidden'
  const world = by === 'planet' ? planet! : hidden
  const now = along({ from: home, angle: angleTo(home, world) }, shift(far(home, world)))
  return { home, now, by }
}

/** The line that shows which way something went. */
export const lineOf = ({ home, now }: Ice): Line => ({ from: home, angle: angleTo(home, now) })

/** Where two lines meet, if they do, in front of both of their rings and before either of them stops. */
export function meet(a: Line, b: Line): Point | undefined {
  const [ax, ay, bx, by] = [Math.cos(a.angle), Math.sin(a.angle), Math.cos(b.angle), Math.sin(b.angle)]
  const cross = ax * by - ay * bx
  if (Math.abs(cross) < 0.02) return undefined
  const [dx, dy] = [b.from.x - a.from.x, b.from.y - a.from.y]
  const onA = (dx * by - dy * bx) / cross
  const onB = (dx * ay - dy * ax) / cross
  const isOn = (at: number, { long = Infinity }: Line) => at > 0 && at < long
  return isOn(onA, a) && isOn(onB, b) ? along(a, onA) : undefined
}

/** How far a spot is from a line, or from where the line starts if the spot is behind it. */
export function beside(line: Line, at: Point): number {
  const away = far(line.from, at)
  const off = between(line.angle, angleTo(line.from, at))
  return off > Math.PI / 2 ? away : away * Math.sin(off)
}
