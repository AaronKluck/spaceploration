/** Pretend players for the echo station. They only see what he sees. */
import { after, hasPair, isWon, movesFrom, opensIn, platesOf, startOf, type Board, type Trail } from './echoBoard'
import { keyOf } from './echoThinking'

/** Steps that this player likes equally well. */
export type Player = (board: Board, trail: Trail, moves: number[]) => number[]

export const guesser: Player = (_board, _trail, moves) => moves

/** Tells for every tile if he can walk there without opening a door. */
const floorOf = ({ tiles }: Board) => (i: number): boolean => tiles[i].kind !== 'door'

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
  const isFloor = floorOf(board)
  if (far(board, trail[0], [board.goal], isFloor) < Infinity) return undefined
  const doors = board.tiles.flatMap(({ kind }, i) => (kind === 'door' && i !== trail[0] && far(board, trail[0], [i], isFloor) < Infinity ? [i] : []))
  const all = doors.map((door) => far(board, door, [board.goal], () => true))
  return doors[all.indexOf(Math.min(...all))]
}

/**
 * A child who has found out what the plates do. He steps on one, goes to the door, and waits there. He only looks at the
 * door in front of him, and never plans further. `patience` is false for one who has not noticed the echo, and goes back
 * to the plate as soon as the door is closed.
 */
const child = (patience: boolean): Player => (board, trail, moves) => {
  const [at] = trail
  const isFloor = floorOf(board)
  const door = doorAhead(board, trail)
  if (door === undefined) return closest(board, moves, [board.goal], isFloor)
  if (moves.includes(door)) return [door]
  const isAtDoor = board.next[at].includes(door)
  const mine = platesOf(board, door)
  // Off to the door, right after the plate or while an echo is on its way.
  const isComing = opensIn(board, trail, door) !== undefined || mine.includes(at)
  if (isComing && !(isAtDoor && !patience)) return isAtDoor ? [at] : closest(board, moves, [door], isFloor)
  const goals = mine.filter((i) => i !== at)
  return closest(board, moves, goals.length ? goals : mine, isFloor)
}

export const watcher = child(true)
export const hurrier = child(false)

/**
 * Does what the ship says after his second miss. For a gate with two buttons: first the far one, then the one beside the
 * gate, and wait there. For two gates: first the button of the first gate, then the other one, and then go.
 */
export const tricky: Player = (board, trail, moves) => {
  const isFloor = floorOf(board)
  const door = doorAhead(board, trail)
  if (door === undefined) return closest(board, moves, [board.goal], isFloor)
  if (moves.includes(door)) return [door]
  const list = buttonsFirst(board, trail, door)
  // For a gate with two buttons, he waits on the last one.
  const next = list[pressed(trail, list)] ?? (platesOf(board, door).length > 1 ? list.at(-1) : undefined)
  if (next !== undefined) return closest(board, moves, [next], isFloor)
  return board.next[trail[0]].includes(door) ? [trail[0]] : closest(board, moves, [door], isFloor)
}

/** The buttons he steps on before he goes through this door, in the order of the trick. */
function buttonsFirst(board: Board, [at]: Trail, door: number): number[] {
  const isFloor = floorOf(board)
  const away = (i: number): number => far(board, i, [door], () => true)
  const mine = platesOf(board, door).sort((a, b) => away(b) - away(a))
  const isLast = far(board, door, [board.goal], isFloor) < Infinity
  if (hasPair(board) || isLast) return mine
  const others = board.tiles.flatMap(({ kind }, i) => (kind === 'plate' && !mine.includes(i) ? [i] : []))
  return [...mine, ...others.filter((i) => far(board, at, [i], isFloor) < Infinity)]
}

/** How many of these his echo is still going to step on, in this order. */
function pressed(trail: Trail, list: number[]): number {
  let many = 0
  for (const at of [...trail].reverse()) if (at === list[many]) many++
  return many
}

/** Knows all the rules, but only thinks `ahead` steps ahead. From there he hopes that every gate is open. */
export const thinker = (ahead: number): Player => (board, trail, moves) => {
  const away = board.tiles.map((_, i) => far(board, i, [board.goal], () => true))
  const all = moves.map((to) => {
    let edge = [after(trail, to)]
    const seen = new Set(edge.map((one) => keyOf(board, one)))
    let best = Infinity
    for (let steps = 1; edge.length; steps++) {
      // Closer to the goal is best, and sooner is a little better.
      for (const [at] of edge) best = Math.min(best, away[at] * 100 + steps)
      if (steps === ahead) break
      edge = edge.flatMap((one) => (isWon(board, one) ? [] : movesFrom(board, one).map((then) => after(one, then)))).filter((one) => !seen.has(keyOf(board, one)) && !!seen.add(keyOf(board, one)))
    }
    return best
  })
  return moves.filter((_, i) => all[i] === Math.min(...all))
}

/** Exactly how likely this player is to win before the steps are used up. */
export function chance(board: Board, player: Player): number {
  let won = 0
  const first = startOf(board)
  /** Everywhere he can be after so many steps, and how likely that is. */
  let now = new Map([[keyOf(board, first), { trail: first, odds: 1 }]])
  const known = new Map<number, Trail[]>()
  const choices = (key: number, trail: Trail): Trail[] => {
    const old = known.get(key)
    if (old) return old
    const all = player(board, trail, movesFrom(board, trail)).map((to) => after(trail, to))
    known.set(key, all)
    return all
  }
  for (let left = board.steps; left; left--) {
    const then: typeof now = new Map()
    for (const [key, { trail, odds }] of now) {
      const all = choices(key, trail)
      for (const one of all) {
        const part = odds / all.length
        if (isWon(board, one)) {
          won += part
          continue
        }
        const to = keyOf(board, one)
        const same = then.get(to)
        if (same) same.odds += part
        else then.set(to, { trail: one, odds: part })
      }
    }
    now = then
  }
  return won
}
