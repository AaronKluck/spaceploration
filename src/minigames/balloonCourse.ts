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

/** Air that rises or sinks. Whoever the wind blows into it is carried one height up or down for free, and stops there. */
export interface Draft extends Spot {
  way: 1 | -1
}

/** What he can do: fly at one of the heights, or drop the little robot. */
export type Move = number | 'drop'

export interface Course {
  /** How many steps the wind blows in one stretch, at each height, from the ground up. */
  winds: number[]
  /** Air to catch in a jar. He needs every one. */
  samples: Spot[]
  /** Dark clouds full of acid. One touch ruins the balloon. */
  storms: Spot[]
  drafts: Draft[]
  /** Where the little robot has to land. Without this, he has none on board. */
  target?: number
  /** His ship, waiting for him. Without one, he only has to get across. */
  ship?: Spot
  /** Where he sets off: this many steps along, at this height. A short course starts farther along. */
  from: number
  start: number
  gas: number
  /** Red crosses show every way to lose with the next pick, not only the dark clouds. */
  warns?: boolean
}

export interface Ride extends Spot {
  /** Every step up or down uses one. */
  gas: number
  heat: number
  /** Which samples he has. */
  jars: boolean[]
  /** The little robot still hangs under the balloon. */
  loaded: boolean
}

/** `astray` is when the little robot lands in the wrong place. */
export type Ending = 'home' | 'storm' | 'hot' | 'missed' | 'astray'

export interface Stretch {
  /** Every spot he touches, in order. */
  path: Spot[]
  after: Ride
  /** Set if the ride is over now. */
  ending?: Ending
}

export const setOff = ({ from, start, gas, samples, target }: Course): Ride => ({
  col: from,
  row: start,
  gas,
  heat: 0,
  jars: samples.map(() => false),
  loaded: target !== undefined,
})

const same = (a: Spot, b: Spot): boolean => a.col === b.col && a.row === b.row

/** The heights he has enough gas for. Staying at this one is free. */
export const choices = ({ winds }: Course, { row, gas }: Ride): number[] => winds.map((_, to) => to).filter((to) => Math.abs(to - row) <= gas)

/** Everything he can do now. */
export const moves = (course: Course, ride: Ride): Move[] => [...choices(course, ride), ...(ride.loaded ? (['drop'] as const) : [])]

export const act = (course: Course, ride: Ride, move: Move): Stretch => (move === 'drop' ? drop(course, ride) : fly(course, ride, move))

/** This pick ends the ride right away, and not at his ship. */
export const losesAtOnce = (course: Course, ride: Ride, move: Move): boolean => ![undefined, 'home'].includes(act(course, ride, move).ending)

/** The next air to catch, or his ship if he has it all. */
export const nextGoal = ({ samples, ship }: Course, { jars }: Ride): Spot | undefined => samples.filter((_, i) => !jars[i]).sort((a, b) => a.col - b.col)[0] ?? ship

/** The way to where a stretch goes wrong. If he blows past something, that is right above or below it. */
export function wayToTrouble(course: Course, ride: Ride, { path, after, ending }: Stretch): Spot[] {
  const goal = nextGoal(course, after)
  if (ending !== 'missed' || !goal) return path
  return path.filter(({ col }) => col <= Math.max(goal.col, ride.col + 1))
}

/** First straight up or down, then along with the wind, as far as the next rising or sinking air. */
export function route({ winds, drafts }: Course, { col, row }: Spot, to: number): Spot[] {
  const path: Spot[] = []
  for (let r = row; r !== to; ) path.push({ col, row: (r += Math.sign(to - r)) })
  for (let c = col + 1; c <= Math.min(col + winds[to], COLS); c++) {
    path.push({ col: c, row: to })
    const draft = drafts.find((d) => same(d, { col: c, row: to }))
    if (draft) return [...path, { col: c, row: to + draft.way }]
  }
  return path
}

/** Flies one stretch at the height he picked. Everything on the way counts, also while rising or sinking. */
export function fly(course: Course, ride: Ride, to: number): Stretch {
  const { samples, storms, ship } = course
  const path: Spot[] = []
  const jars = [...ride.jars]
  const gas = ride.gas - Math.abs(to - ride.row)
  const land = (ending?: Ending): Stretch => {
    const spot = path[path.length - 1]
    return { path, after: { ...ride, ...spot, gas, heat: heatAt(spot, ride.heat), jars }, ending }
  }
  for (const spot of route(course, ride, to)) {
    path.push(spot)
    if (storms.some((s) => same(s, spot))) return land('storm')
    samples.forEach((s, i) => (jars[i] ||= same(s, spot)))
    if (ship && same(ship, spot)) return land(jars.every(Boolean) && !ride.loaded ? 'home' : 'missed')
  }
  const { col } = path[path.length - 1]
  if (blewPast(course, col, jars, ride.loaded)) return land('missed')
  if (col >= COLS) return land(ship ? 'missed' : 'home')
  return land(heatAt(path[path.length - 1], ride.heat) >= TOO_HOT ? 'hot' : undefined)
}

/** Hotter for every stretch that ends near the ground, and cool again up high. */
const heatAt = ({ row }: Spot, heat: number): number => (row === 0 ? heat + 1 : row >= COOL ? 0 : heat)

/** The wind never blows back, so whatever is behind him now is lost. */
const blewPast = ({ samples, target }: Course, col: number, jars: boolean[], loaded: boolean): boolean =>
  samples.some((s, i) => !jars[i] && s.col < col) || (loaded && target! < col)

/** Where the little robot falls. At every height on its way down, the wind blows it as far as it would blow the balloon. */
export function fall({ winds }: Course, { col, row }: Spot): Spot[] {
  const path: Spot[] = []
  for (let r = row - 1; r >= 0; r--) path.push({ col: (col += winds[r]), row: r })
  return path
}

/** Where on the ground it lands. */
export const landsAt = (course: Course, from: Spot): number => fall(course, from).at(-1)?.col ?? from.col

function drop(course: Course, ride: Ride): Stretch {
  const isGood = landsAt(course, ride) === course.target
  return { path: [], after: { ...ride, loaded: false }, ending: isGood ? undefined : 'astray' }
}
