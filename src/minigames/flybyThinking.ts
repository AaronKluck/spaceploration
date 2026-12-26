import { aimAt, apart, HALF_PICTURE, troubleWith, type Board, type Wish } from './flybyBoard'
import { canTurn, emptyPlan, type Plan } from './flybyPlan'

interface Option {
  aimed: Wish
  aim: number
  got: Wish[]
}

const known = new WeakMap<Board, Option[][]>()

/** The pictures that would work from each stop, if the camera already points there. */
export function optionsOf(board: Board): Option[][] {
  const options = known.get(board) ?? Array.from({ length: board.stops }, (_, stop) => optionsAt(board, stop))
  known.set(board, options)
  return options
}

/** Looks at each moon just once, because dealing goes through thousands of boards. */
function optionsAt(board: Board, stop: number): Option[] {
  const inSight = board.wishes.filter((wish) => !troubleWith(board, wish, stop)).map((wish) => ({ wish, aim: aimAt(board, wish, stop) }))
  return inSight.map(({ wish: aimed, aim }) => ({ aimed, aim, got: inSight.filter((other) => apart(other.aim, aim) <= HALF_PICTURE).map(({ wish }) => wish) }))
}

/** Every plan that gets it all, without a wasted picture. Stops looking after `most`. */
export function solutions(board: Board, most = Infinity): Plan[] {
  const options = optionsOf(board)
  /** What can still be had from each stop on. */
  const later = options.map((_, from) => new Set(options.slice(from).flatMap((list) => list.flatMap(({ got }) => got))))
  const found: Plan[] = []
  const plan = emptyPlan(board)
  const look = (stop: number, left: Wish[], film: number, last?: { stop: number; aim: number }): void => {
    if (found.length >= most) return
    if (!left.length) return void found.push([...plan])
    if (stop === board.stops || !film || left.some((wish) => !later[stop].has(wish))) return
    for (const { aimed, aim, got } of options[stop]) {
      const rest = left.filter((wish) => !got.includes(wish))
      if (rest.length === left.length || (last && !canTurn(board, last, { stop, aim }))) continue
      plan[stop] = aimed
      look(stop + 1, rest, film - 1, { stop, aim })
      plan[stop] = undefined
    }
    look(stop + 1, left, film, last)
  }
  look(0, [...board.wishes], board.film)
  return found
}

/**
 * How often he would win by going through the stops in order, and taking the fullest picture that works right there,
 * without looking ahead. Worked out exactly.
 */
export function luckOfHurrying(board: Board): number {
  const options = optionsOf(board)
  const chance = (stop: number, left: Wish[], film: number, last?: { stop: number; aim: number }): number => {
    if (!left.length) return 1
    if (stop === board.stops || !film) return 0
    const next = (got: Wish[]) => left.filter((wish) => !got.includes(wish))
    const open = options[stop].filter(({ got, aim }) => next(got).length < left.length && (!last || canTurn(board, last, { stop, aim })))
    if (!open.length) return chance(stop + 1, left, film, last)
    const fewest = Math.min(...open.map(({ got }) => next(got).length))
    const fullest = open.filter(({ got }) => next(got).length === fewest)
    return fullest.reduce((sum, { aim, got }) => sum + chance(stop + 1, next(got), film - 1, { stop, aim }), 0) / fullest.length
  }
  return chance(0, [...board.wishes], board.film)
}
