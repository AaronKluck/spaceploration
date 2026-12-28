/** Pretend players for the echo station. They only see what he sees. */
import { after, isWon, movesFrom, opensIn, startOf, type Board, type Trail } from './echoBoard'
import { keyOf } from './echoThinking'

/** Steps that this player likes equally well. */
export type Player = (board: Board, trail: Trail, moves: number[]) => number[]

export const guesser: Player = (_board, _trail, moves) => moves

/** How far it is to one of these tiles, over tiles he may use. */
function far(board: Board, from: number, goals: number[], isFree: (tile: number) => boolean): number {
  const seen = new Set([from])
  let edge = [from]
  for (let steps = 0; edge.length; steps++) {
    if (edge.some((i) => goals.includes(i))) return steps
    edge = edge.flatMap((i) => board.next[i]).filter((i) => !seen.has(i) && (goals.includes(i) || isFree(i)) && !!seen.add(i))
  }
  return Infinity
}

const closest = (board: Board, moves: number[], goals: number[], isFree: (tile: number) => boolean): number[] => {
  const all = moves.map((to) => far(board, to, goals, isFree))
  return moves.filter((_, i) => all[i] === Math.min(...all))
}

/** The first door on the straight way to the goal, seen from where he is. */
function doorAhead(board: Board, trail: Trail): number | undefined {
  const isFloor = (i: number): boolean => board.tiles[i].kind !== 'door'
  if (far(board, trail[0], [board.goal], isFloor) < Infinity) return undefined
  const doors = board.tiles.flatMap(({ kind }, i) => (kind === 'door' && i !== trail[0] && far(board, trail[0], [i], isFloor) < Infinity ? [i] : []))
  const all = doors.map((door) => far(board, door, [board.goal], () => true))
  return doors[all.indexOf(Math.min(...all))]
}

const plates = (board: Board, door: number): number[] => board.tiles.flatMap(({ kind, color }, i) => (kind === 'plate' && color === board.tiles[door].color ? [i] : []))

/**
 * A child who has found out what the plates do. He steps on one, goes to the door, and waits there. He only looks at the
 * door in front of him, and never plans further. `patience` is false for one who has not noticed the echo, and goes back
 * to the plate as soon as the door is closed.
 */
const child = (patience: boolean): Player => (board, trail, moves) => {
  const [at] = trail
  const isFloor = (i: number): boolean => board.tiles[i].kind !== 'door'
  const door = doorAhead(board, trail)
  if (door === undefined) return closest(board, moves, [board.goal], isFloor)
  if (moves.includes(door)) return [door]
  const isAtDoor = board.next[at].includes(door)
  const mine = plates(board, door)
  // Off to the door, right after the plate or while an echo is on its way.
  const isComing = opensIn(board, trail, door) !== undefined || mine.includes(at)
  if (isComing && !(isAtDoor && !patience)) return isAtDoor ? [at] : closest(board, moves, [door], isFloor)
  const goals = mine.filter((i) => i !== at)
  return closest(board, moves, goals.length ? goals : mine, isFloor)
}

export const watcher = child(true)
export const hurrier = child(false)

/** Exactly how likely this player is to win before the steps are used up. */
export function chance(board: Board, player: Player): number {
  const known = new Map<string, number>()
  const from = (trail: Trail, left: number): number => {
    if (isWon(board, trail)) return 1
    if (!left) return 0
    const key = `${keyOf(board, trail)} ${left}`
    const old = known.get(key)
    if (old !== undefined) return old
    const liked = player(board, trail, movesFrom(board, trail))
    const odds = liked.reduce((sum, to) => sum + from(after(trail, to), left - 1), 0) / (liked.length || 1)
    known.set(key, odds)
    return odds
  }
  return from(startOf(board), board.steps)
}
