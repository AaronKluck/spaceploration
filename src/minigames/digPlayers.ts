import type { DigTwist } from '../content/place'
import { buried, COLS, GAS_DRAIN, lights, melt, RADAR_WIDTH, reachable, strip, touching, whoosh, type Board, type Cell } from './digBoard'
import { deal, levelAt, type Deal } from './digDeal'
import { plainToSee, planDig, strike, workOut } from './digThinking'

/** Pretend players, to check that thinking wins and tapping does not. Each says which block to tap next. */
export type Player = (board: Board, treasures: number) => Cell

const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
const choices = (board: Board) => board.flat().filter((c) => reachable(board, c))
const closed = (cells: Iterable<Cell>) => [...cells].filter((c) => !c.open)

/** The first tap toward any of these, if there are any. */
const toward = (board: Board, wanted: Cell[]): Cell | undefined => (wanted.length ? planDig(board, wanted)[0] : undefined)

/** Uses only what is on the screen: works out where the treasure is, then plans the shortest dig. */
export const thinker: Player = (board, treasures) => planDig(board, closed(workOut(board, treasures)))[0]

/** Taps anything. */
export const guesser: Player = (board) => pick(choices(board))

/** Digs toward treasure that the radar shows. Taps anything that touches a lit panel, without working out which one it is. */
export const halfThinker: Player = (board) => {
  const shown = closed(board.flat()).filter((c) => c.looked && c.treasure)
  const near = choices(board).filter((c) => !c.scanned && touching(board, c).some((n) => n.scanned && lights(board, n) > 0))
  return toward(board, shown) ?? pick(near.length ? near : choices(board))
}

/** Reads one light at a time, and never combines two of them. */
export const oneLight: Player = (board, treasures) => toward(board, closed(plainToSee(board))) ?? halfThinker(board, treasures)

/** Plays a whole dig, however many boards deep it is. With tools, he uses the radar on the first board and the robot on the last one, which works best. */
export function winsDig(twists: DigTwist[], player: Player, jumps: number, hasTools = false, misses = 0): boolean {
  const { boards } = levelAt(jumps)
  return Array.from({ length: boards }).every((_, i) => {
    const round = deal(twists, jumps, misses)
    if (hasTools && i === 0) for (const c of strip(round.board, anyColumn(), RADAR_WIDTH)) c.looked = true
    if (hasTools && i === boards - 1) meltDown(round.board, player === guesser ? anyColumn() : bestColumn(round.board))
    return wins(round, player)
  })
}

export const winRate = (twists: DigTwist[], player: Player, jumps: number, games: number, hasTools = false, misses = 0): number =>
  Array.from({ length: games }, () => winsDig(twists, player, jumps, hasTools, misses)).filter(Boolean).length / games

/** Plays one board like the real game. True if all the treasure was found before the battery ran out. */
function wins({ board, treasures, battery }: Deal, player: Player): boolean {
  while (battery > 0 && buried(board).length) {
    const cell = player(board, treasures)
    battery--
    if (!strike(board, cell) || cell.kind !== 'gas') continue
    battery -= GAS_DRAIN
    whoosh(board, cell)
  }
  return !buried(board).length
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
