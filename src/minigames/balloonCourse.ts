/** The rules of the balloon ride. No 3D in here. */

/** How many steps the wind has to carry him to get across. */
export const COLS = 12
/** This many stretches near the hot ground, without cooling off up high in between, cook the robot. */
export const TOO_HOT = 3
/** From this height up, the air is cool. */
export const COOL = 2

export interface Spot {
  col: number
  /** 0 is just above the ground. */
  row: number
}

export interface Course {
  /** How many steps the wind blows in one stretch, at each height, from the ground up. */
  winds: number[]
  /** Air to catch in a jar. He needs every one. */
  samples: Spot[]
  /** Dark clouds full of acid. One touch ruins the balloon. */
  storms: Spot[]
  /** His ship, waiting for him. Without one, he only has to get across. */
  ship?: Spot
  start: number
  gas: number
}

export interface Ride extends Spot {
  /** Every step up or down uses one. */
  gas: number
  heat: number
  /** Which samples he has. */
  jars: boolean[]
}

export type Ending = 'home' | 'storm' | 'hot' | 'missed'

export interface Stretch {
  /** Every spot he touches, in order. */
  path: Spot[]
  after: Ride
  /** Set if the ride is over now. */
  ending?: Ending
}

export const setOff = ({ start, gas, samples }: Course): Ride => ({ col: 0, row: start, gas, heat: 0, jars: samples.map(() => false) })

const same = (a: Spot, b: Spot): boolean => a.col === b.col && a.row === b.row

/** The heights he has enough gas for. Staying at this one is free. */
export const choices = ({ winds }: Course, { row, gas }: Ride): number[] => winds.map((_, to) => to).filter((to) => Math.abs(to - row) <= gas)

/** First straight up or down, then along with the wind. */
export function route({ winds }: Course, { col, row }: Spot, to: number): Spot[] {
  const path: Spot[] = []
  for (let r = row; r !== to; ) path.push({ col, row: (r += Math.sign(to - r)) })
  for (let c = 1; c <= winds[to] && col + c <= COLS; c++) path.push({ col: col + c, row: to })
  return path
}

/** Flies one stretch at the height he picked. Everything on the way counts, also while rising or sinking. */
export function fly(course: Course, ride: Ride, to: number): Stretch {
  const { samples, storms, ship } = course
  const path: Spot[] = []
  const jars = [...ride.jars]
  const gas = ride.gas - Math.abs(to - ride.row)
  const heat = to === 0 ? ride.heat + 1 : to >= COOL ? 0 : ride.heat
  const land = (ending?: Ending): Stretch => ({ path, after: { ...path[path.length - 1], gas, heat, jars }, ending })
  for (const spot of route(course, ride, to)) {
    path.push(spot)
    if (storms.some((s) => same(s, spot))) return land('storm')
    samples.forEach((s, i) => (jars[i] ||= same(s, spot)))
    if (ship && same(ship, spot)) return land(jars.every(Boolean) ? 'home' : 'missed')
  }
  const { col } = path[path.length - 1]
  // The wind never blows back.
  if (samples.some((s, i) => !jars[i] && s.col < col)) return land('missed')
  if (col >= COLS) return land(ship ? 'missed' : 'home')
  return land(heat >= TOO_HOT ? 'hot' : undefined)
}
