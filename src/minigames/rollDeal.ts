import type { Wheel } from '../content/place'
import { insideOf, isWon, startOf, tumble, turn, WAYS, type Board, type Kind, type Spot, type Thing, type Way } from './rollBoard'
import { dotsWin, luck, shortest } from './rollThinking'

type Random = () => number

/** Turns he has on top of the fewest it takes. Each miss adds one, up to the second number. */
const SPARE = { first: 2, most: 5 }
/** Someone who turns the wheel any old way should win a board this rarely. */
const LUCKIEST = 0.2

export interface Deal {
  board: Board
  /** One of the shortest ways to win. */
  answer: Way[]
}

export const batteryFor = ({ answer }: Deal, misses: number): number => answer.length + Math.min(SPARE.first + misses, SPARE.most)

/** A new wheel that needs thought, and really needs everything that is in it. */
export function tryDeal(wheel: Wheel, random: Random): Deal | undefined {
  const board = shuffled(wheel, random)
  const answer = board && check(wheel, board)
  return answer ? { board: board!, answer } : undefined
}

export function deal(wheel: Wheel, random: Random = Math.random): Deal {
  for (;;) {
    const board = shuffled(wheel, random)
    const answer = board && check(wheel, board)
    if (answer) return { board, answer }
  }
}

function shuffled({ size, walls, hot = 0, diamonds, rocks = 0, bubbles = 0 }: Wheel, random: Random): Board | undefined {
  const free = insideOf(size)
  const take = (): Spot => free.splice(Math.floor(random() * free.length), 1)[0]
  const some = (count: number): Spot[] => Array.from({ length: count }, take)
  const put = (kind: Kind, count: number): Thing[] => some(count).map((at) => ({ kind, at }))
  const loose: Board = {
    size,
    walls: new Set(some(walls)),
    hot: new Set(some(hot)),
    box: take(),
    chimney: bubbles ? take() : undefined,
    things: [...put('diamond', diamonds), ...put('rock', rocks), ...put('bubble', bubbles)],
  }
  // Nothing should fall before his first turn.
  const { state, falls } = tumble(loose, startOf(loose))
  if (falls.some(({ end }) => end)) return undefined
  return { ...loose, things: loose.things.map((thing, i) => ({ ...thing, at: state.at[i]! })) }
}

/** The answer, if this board is a good one. */
function check(wheel: Wheel, board: Board): Way[] | undefined {
  const { turns, gentle } = wheel
  const start = startOf(board)
  const answer = shortest(board, start, turns)
  if (answer?.length !== turns || new Set(answer).size < 2) return undefined
  if (WAYS.some((way) => canSpin(board, way, turns + SPARE.most))) return undefined
  if (luck(board, start, turns + SPARE.first) > LUCKIEST) return undefined
  if (gentle && !dotsWin(board, start, turns + SPARE.first)) return undefined
  return needsAll(wheel, board) ? answer : undefined
}

/** Whether it is won by turning the same way over and over. */
function canSpin(board: Board, way: Way, most: number): boolean {
  let state = startOf(board)
  for (let i = 0; i < most && !state.lost; i++) {
    state = turn(board, state, way).state
    if (isWon(board, state)) return true
  }
  return false
}

/** Takes one kind of thing away at a time. If the board gets no easier or harder, that thing was only decoration. */
function needsAll({ turns, hot, rocks, bubbles, plug }: Wheel, board: Board): boolean {
  const without = (kind: Kind): Board => ({ ...board, things: board.things.filter((t) => t.kind !== kind) })
  const fewest = (other: Board, most: number) => shortest(other, startOf(other), most)?.length ?? Infinity
  // The easy way leads over a hot hole.
  if (hot && !plug && fewest({ ...board, hot: new Set() }, turns - 1) === Infinity) return false
  // It takes a rock to close a hole, or to stand in the way.
  if (rocks && fewest(without('rock'), turns + 2) < Infinity) return false
  // With only the diamonds to think about, it would be easier.
  if (bubbles && fewest(without('bubble'), turns - 1) === Infinity) return false
  if (!plug) return true
  const walled: Board = { ...board, hot: new Set(), walls: new Set([...board.walls, ...board.hot]) }
  return fewest(walled, turns + 2) === Infinity
}
