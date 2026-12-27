import { aimAt, apart, HALF_PICTURE, troubleWith, type Board, type Trouble, type Wish } from './flybyBoard'

/** What the camera should take a picture of at each stop, or nothing. */
export type Plan = (Wish | undefined)[]

export const emptyPlan = ({ stops }: Board): Plan => Array.from({ length: stops }, () => undefined)

export const shotsIn = (plan: Plan): number => plan.filter(Boolean).length

/** The camera gets from one picture to the other in time. */
export const canTurn = (board: Board, from: { stop: number; aim: number }, to: { stop: number; aim: number }): boolean =>
  apart(from.aim, to.aim) <= board.turn * Math.abs(to.stop - from.stop)

/** The planned pictures right before and right after this stop, not counting this one. */
export function neighbors(board: Board, plan: Plan, stop: number): { stop: number; aim: number }[] {
  const shot = (at: number) => ({ stop: at, aim: aimAt(board, plan[at]!, at) })
  const planned = plan.flatMap((wish, at) => (wish && at !== stop ? [at] : []))
  return [planned.filter((at) => at < stop).at(-1), planned.find((at) => at > stop)].flatMap((at) => (at === undefined ? [] : [shot(at)]))
}

/** The camera could point this way at this stop, and still take the pictures before and after it. */
export const canPoint = (board: Board, plan: Plan, stop: number, aim: number): boolean => neighbors(board, plan, stop).every((shot) => canTurn(board, shot, { stop, aim }))

/** Everything he wants that is in a picture aimed at this. Two moons close together fit in one. */
export function inPicture(board: Board, aimed: Wish, stop: number): Wish[] {
  const aim = aimAt(board, aimed, stop)
  return board.wishes.filter((wish) => (wish === aimed || apart(aimAt(board, wish, stop), aim) <= HALF_PICTURE) && !troubleWith(board, wish, stop))
}

export interface Shot {
  stop: number
  aimed: Wish
  got: Wish[]
  /** What went wrong. A blurry picture means that the camera was still turning. */
  trouble?: Trouble | 'blurry'
}

/** What really happens on the flight. After a blurry picture, the camera still ends up where it was going. */
export function flyPlan(board: Board, plan: Plan): Shot[] {
  const shots: Shot[] = []
  let last: { stop: number; aim: number } | undefined
  plan.forEach((aimed, stop) => {
    if (!aimed) return
    const now = { stop, aim: aimAt(board, aimed, stop) }
    const trouble = last && !canTurn(board, last, now) ? 'blurry' : troubleWith(board, aimed, stop)
    shots.push({ stop, aimed, trouble, got: trouble === 'blurry' ? [] : inPicture(board, aimed, stop) })
    last = now
  })
  return shots
}

/** The stops where a picture goes wrong. */
export const badStops = (shots: Shot[]): Set<number> => new Set(shots.filter(({ trouble }) => trouble).map(({ stop }) => stop))

/** What he still has no good picture of. */
export function missingFrom(board: Board, plan: Plan): Wish[] {
  const got = new Set(flyPlan(board, plan).flatMap((shot) => shot.got))
  return board.wishes.filter((wish) => !got.has(wish))
}
