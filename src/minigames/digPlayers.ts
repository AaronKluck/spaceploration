import type { DigLevel, DigTwist } from '../content/place'
import { buried, COLS, lights, melt, RADAR_WIDTH, reachable, strip, touching, type Board, type Cell } from './digBoard'
import { deal, type Deal } from './digDeal'
import { byId, plan, straightOn } from './digPlanner'
import { plainToSee, workOut } from './digThinking'
import { isSwallowed, strike, tap, type Dig } from './digTurns'

/** Pretend players, to check that thinking wins and tapping does not. Each says which block to tap next. */
export type Player = (dig: Dig, treasures: number) => Cell

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
const choices = (board: Board) => board.flat().filter((c) => reachable(board, c))
const closed = (cells: Iterable<Cell>) => [...cells].filter((c) => !c.open)

/** The first tap toward any of these, if there are any. */
function toward(dig: Dig, wanted: Cell[]): Cell | undefined {
  const [id] = (wanted.length && plan(dig, wanted)) || []
  return id === undefined ? undefined : byId(dig.board, id)
}

/** Uses only what is on the screen: works out where the treasure is, then plans the shortest dig, again after every tap. */
export const thinker: Player = (dig, treasures) => toward(dig, closed(workOut(dig.board, treasures))) ?? guesser(dig, treasures)

/** Taps anything. */
export const guesser: Player = ({ board }) => pick(choices(board))

/** Digs toward treasure that the radar shows. Taps anything that touches a lit panel, without working out which one it is. */
export const halfThinker: Player = (dig) => {
  const { board } = dig
  const shown = closed(board.flat()).filter((c) => c.looked && c.treasure)
  const near = choices(board).filter((c) => !c.scanned && touching(board, c).some((n) => n.scanned && !n.dim && lights(board, n) > 0))
  return toward(dig, shown) ?? pick(near.length ? near : choices(board))
}

/** Reads one light at a time, and never combines two of them. */
export const oneLight: Player = (dig, treasures) => toward(dig, closed(plainToSee(dig.board))) ?? halfThinker(dig, treasures)

/** Knows where everything is, and digs straight to the nearest one, as if the ground never changed. */
export const straight: Player = (dig) => straightOn(dig) ?? pick(choices(dig.board))

/** Plays a whole dig, however many boards deep it is. With tools, he uses the radar on the first board and the robot on the last one, which works best. */
function winsDig(twists: DigTwist[], player: Player, level: DigLevel, hasTools = false, misses = 0): boolean {
  return Array.from({ length: level.boards }).every((_, i) => {
    const round = deal(twists, level, misses)
    const { board } = round.dig
    if (hasTools && i === 0) for (const c of strip(board, anyColumn(), RADAR_WIDTH)) c.looked = true
    if (hasTools && i === level.boards - 1) meltDown(board, player === guesser ? anyColumn() : bestColumn(board))
    return wins(round, player)
  })
}

export const winRate = (twists: DigTwist[], player: Player, level: DigLevel, games: number, hasTools = false, misses = 0): number =>
  Array.from({ length: games }, () => winsDig(twists, player, level, hasTools, misses)).filter(Boolean).length / games

/** Plays one board like the real game. True if all the treasure was found before the battery ran out. */
function wins({ dig, treasures, battery }: Deal, player: Player): boolean {
  while (battery > 0 && buried(dig.board).length && !isSwallowed(dig.board)) battery -= 1 + tap(dig, player(dig, treasures))
  return !buried(dig.board).length
}

/** Follows the way that came with the board. Returns how much battery is left, or nothing if that way does not win. */
export function follow({ dig, taps, battery }: Deal): number | undefined {
  for (const id of taps) {
    const cell = byId(dig.board, id)
    if (!reachable(dig.board, cell)) return undefined
    battery -= 1 + tap(dig, cell)
  }
  return buried(dig.board).length ? undefined : battery
}

const anyColumn = () => Math.floor(Math.random() * COLS)

/** The column with the most treasure that is plain to see. */
function bestColumn(board: Board): number {
  const count = Array.from({ length: COLS }, () => 0)
  for (const c of closed(plainToSee(board))) count[c.col]++
  return count.indexOf(Math.max(...count))
}

function meltDown(board: Board, col: number): void {
  for (const c of strip(board, col, 1)) {
    if (c.open) continue
    if (c.kind === 'boom') strike(board, c)
    else melt(c)
  }
}
