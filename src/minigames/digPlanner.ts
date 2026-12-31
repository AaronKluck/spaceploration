import type { DigTwist } from '../content/place'
import { buried, copyOf, reachable, type Board, type Cell } from './digBoard'
import { planDig, shortestPath, tapsToBreak, workOut } from './digThinking'
import { helpersOn, isSwallowed, relight, tap, type Dig } from './digTurns'

/** Finds a good way to dig where the ground changes by itself. It tries many ways, and keeps the shortest. */

const TRIES = 25
/** Nobody needs more taps than this for one board. */
const MOST = 40

/** Whoever digs as if a twist were not there needs at least this many more taps. Otherwise, it would only be a decoration. */
const WORTH: Partial<Record<DigTwist, number>> = { sand: 1, ooze: 1, gates: 2, slide: 2, burrow: 2, lava: 2 }

/** These never help him. If they cost him nothing either, they may as well not be there. */
const HARDER: DigTwist[] = ['sand', 'ooze', 'lava']
const isHarder = ({ twists }: Dig): boolean => twists.every((twist) => HARDER.includes(twist))

/** Where only his taps change the ground, there is a quicker way to plan. */
const STILL: DigTwist[] = ['tough', 'boom', 'gas']
const isStill = ({ twists }: Dig): boolean => twists.every((twist) => STILL.includes(twist))

/** The taps that dig up all of these, by the ids of the blocks. Undefined if it found no way with at most this many. */
export function plan(dig: Dig, wanted: Cell[], most = MOST): number[] | undefined {
  if (dig.twists.includes('dark')) return feelTheWay(dig)
  if (!isStill(dig)) return bestOf(dig, wanted, most)
  const taps = planDig(dig.board, wanted)
  return taps.length ? taps.map(({ id }) => id) : undefined
}

/** The most taps that a good way can take, so that he has to think about the special things here. Zero if they make no difference. */
export function mostTaps(dig: Dig): number {
  const extra = Math.max(0, ...dig.twists.map((twist) => WORTH[twist] ?? 0))
  if (!extra) return MOST
  const trial = { ...dig, board: copyOf(dig.board) }
  let used = 0
  for (let step = straightOn(trial); step && used < MOST; step = straightOn(trial)) used += 1 + tap(trial, step)
  if (isSwallowed(trial.board) || buried(trial.board).length) return MOST
  return isHarder(dig) && used - planDig(dig.board, buried(dig.board)).length < extra ? 0 : used - extra
}

/** The next tap of somebody who digs to the treasure as if the ground never changed. */
export const straightOn = ({ board }: Dig): Cell | undefined => shortestPath(board, buried(board).filter((c) => !c.sunk), tapsToBreak)[0]

function bestOf(dig: Dig, wanted: Cell[], most: number): number[] | undefined {
  const helpers = helpersOn(dig.board)
  /** As good as if the ground never changed. */
  const enough = isHarder(dig) ? planDig(dig.board, wanted).length : 0
  let best = walk(dig, [wanted], most)
  for (let i = 0; i < TRIES && !(best && best.length <= enough); i++) {
    const some = helpers.filter(() => Math.random() < 0.5)
    const goals = shuffle([...wanted, ...some]).map((c) => [c])
    best = walk(dig, goals, best ? best.length - 1 : most) ?? best
  }
  return best
}

/** Goes to one goal after the other, and thinks again after every tap. Undefined if it takes too long, or if there is no way. */
function walk(dig: Dig, goals: Cell[][], most: number): number[] | undefined {
  const trial = { ...dig, board: copyOf(dig.board) }
  const cells = new Map(trial.board.flat().map((c) => [c.id, c]))
  const todo = goals.map((some) => some.map(({ id }) => cells.get(id)!))
  // A bit of luck, so that it does not always pick the same one of two ways that look as good.
  const luck = new Map(trial.board.flat().map((c) => [c, Math.random() * 0.4]))
  const taps: number[] = []
  for (;;) {
    const next = todo.map((some) => some.filter((c) => !c.open)).find((some) => some.length)
    if (!next) return taps
    if (taps.length >= most || isSwallowed(trial.board)) return undefined
    const [step, ...rest] = shortestPath(trial.board, next, (c) => cost(trial.board, c) + luck.get(c)!)
    if (!step || taps.length + 1 + rest.length > most) return undefined
    taps.push(step.id)
    tap(trial, step)
  }
}

/** About how many taps a block takes. Loose sand falls in from above. */
function cost(board: Board, c: Cell): number {
  let sand = 0
  while (board[c.row - 1 - sand]?.[c.col].kind === 'sand' && !board[c.row - 1 - sand][c.col].open) sand++
  return tapsToBreak(c) + sand
}

/** In the dark, every treasure has to lead to the next one, because its hole lights up what is around it. */
function feelTheWay(dig: Dig): number[] | undefined {
  const trial = { ...dig, board: copyOf(dig.board) }
  const all = trial.board.flat().filter((c) => c.treasure)
  const taps: number[] = []
  relight(trial)
  while (all.some((c) => !c.open)) {
    const known = [...workOut(trial.board, all.length)].filter((c) => !c.open)
    const [step] = shortestPath(trial.board, known, tapsToBreak)
    if (!step || !reachable(trial.board, step)) return undefined
    taps.push(step.id)
    tap(trial, step)
  }
  return taps
}

export function shuffle<T>(list: T[]): T[] {
  return list.map((item) => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}

export const byId = (board: Board, id: number): Cell => board.flat().find((c) => c.id === id)!
