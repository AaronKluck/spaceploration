/** Pretend players for the diamond wheel. They only see what he sees. */
import { startOf, turn, WAYS, type Board, type State, type Way } from './rollBoard'
import { batteryFor, type Deal } from './rollDeal'
import { shortest } from './rollThinking'

export type Player = (board: Board, state: State, battery: number, random: () => number) => Way

const either = (random: () => number): Way => WAYS[Math.floor(random() * WAYS.length)]

/** Works out the whole way before the first turn. */
export const planner: Player = (board, state, battery, random) => shortest(board, state, battery)?.[0] ?? either(random)

/** Turns the wheel any old way. */
export const tapper: Player = (_board, _state, _battery, random) => either(random)

/** Always turns the same way, like a real wheel. */
export const spinner: Player = () => 'right'

const homeIn = (board: Board, state: State): number => (state.lost ? -1 : state.at.filter((at, i) => at === undefined && board.things[i].kind !== 'rock').length)

/** Looks one turn ahead: takes what falls into the right hole, and stays away from the hot ones. */
export const peeker: Player = (board, state, _battery, random) => {
  const [left, right] = WAYS.map((way) => homeIn(board, turn(board, state, way).state))
  return left === right ? either(random) : left > right ? 'left' : 'right'
}

/** Plays one wheel until it is won or lost. */
export function wins(round: Deal, player: Player, misses: number, random: () => number): boolean {
  const { board } = round
  let state = startOf(board)
  for (let battery = batteryFor(round, misses); battery > 0; battery--) {
    state = turn(board, state, player(board, state, battery, random)).state
    if (state.lost) return false
    if (state.at.every((at, i) => at === undefined || board.things[i].kind === 'rock')) return true
  }
  return false
}
