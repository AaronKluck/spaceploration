import { describe, expect, it } from 'vitest'
import type { DigTwist, Place, Sight } from '../content/place'
import { jumpsFromEarth, places } from '../content/places'
import { around, blast, buried, emptyBoard, GAS_DRAIN, hit, lights, reachable, touching, whoosh, type Board, type Cell } from './digBoard'
import { deal, type Deal } from './digDeal'
import { plainToSee, planDig, strike, workOut } from './digThinking'

const MIXES: DigTwist[][] = [[], ['tough'], ['boom'], ['gas'], ['tough', 'boom'], ['tough', 'gas'], ['boom', 'gas'], ['tough', 'boom', 'gas']]
const GAMES = 150
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
const count = (board: Board, kind: Cell['kind']) => board.flat().filter((c) => c.kind === kind).length
const choices = (board: Board) => board.flat().filter((c) => reachable(board, c))

type Player = (board: Board, treasures: number) => Cell

/** Uses only what is on the screen: works out where the treasure is, then plans the shortest dig. */
const thinker: Player = (board, treasures) => planDig(board, [...workOut(board, treasures)].filter((c) => !c.open))[0]
/** Taps anything. */
const guesser: Player = (board) => pick(choices(board))
/** Taps anything that touches a lit panel, without working out which one it is. */
const halfThinker: Player = (board) => {
  const near = choices(board).filter((c) => !c.scanned && touching(board, c).some((n) => n.scanned && lights(board, n) > 0))
  return pick(near.length ? near : choices(board))
}

/** Plays one round like the real game. True if all the treasure was found before the battery ran out. */
function wins({ board, treasures, battery }: Deal, next: Player): boolean {
  while (battery > 0 && buried(board).length) {
    const cell = next(board, treasures)
    battery--
    if (!strike(board, cell) || cell.kind !== 'gas') continue
    battery -= GAS_DRAIN
    whoosh(board, cell)
  }
  return !buried(board).length
}

/** Reads one light at a time, and never combines two of them. */
const oneLight: Player = (board, treasures) => {
  const found = [...plainToSee(board)].filter((c) => !c.open)
  return (found.length ? planDig(board, found)[0] : undefined) ?? halfThinker(board, treasures)
}

const winRate = (twists: DigTwist[], player: Player, jumps = 1, misses = 0): number =>
  Array.from({ length: GAMES }, () => wins(deal(twists, jumps, misses), player)).filter(Boolean).length / GAMES

const DIGS = MIXES.flatMap((twists) => [1, 5].map((jumps) => [twists.join(' + ') || 'plain', jumps, twists] as const))

describe.each(DIGS)('a %s dig, %i jumps from Earth', (_, jumps, twists) => {
  it('can always be won by following the lights', () => expect(winRate(twists, thinker, jumps)).toBe(1))
  it('is usually lost by tapping at random', () => expect(winRate(twists, guesser, jumps)).toBeLessThan(0.05))
  it('is usually lost by tapping near lights without thinking', () => expect(winRate(twists, halfThinker, jumps)).toBeLessThan(0.25))

  it('is dealt fairly', () => {
    for (let i = 0; i < GAMES; i++) {
      const { board, treasures } = deal(twists, jumps)
      expect(buried(board)).toHaveLength(treasures)
      expect(workOut(board, treasures)).toEqual(new Set(buried(board)))
      expect(board[0].some((c) => c.treasure || c.kind !== 'plain')).toBe(false)
      expect(buried(board).some((c) => c.scanned || c.kind === 'boom' || c.kind === 'gas')).toBe(false)
      for (const c of board.flat().filter((c) => c.kind === 'gas')) expect(around(board, c).some((n) => n.kind === 'gas')).toBe(false)
    }
  })
})

describe('dig rules', () => {
  it('starts plain on the Moon, and adds one thing at a time', () => {
    const { moon, vesta, ceres } = places
    const twists = [moon, vesta, ceres].map(({ puzzle }: Place) => puzzle.kind === 'dig' && puzzle.twists)
    expect(twists).toEqual([undefined, ['boom'], ['tough', 'boom']])
    expect(count(deal().board, 'plain')).toBe(deal().board.flat().length)
  })

  it('gets harder on worlds farther from Earth, for someone who does not combine the lights', () => {
    const digs = Object.values(places).flatMap(({ id, puzzle }: Sight) => (puzzle?.kind === 'dig' ? [{ jumps: jumpsFromEarth(id), twists: puzzle.twists ?? [] }] : []))
    const rateAt = (jumps: number) => {
      const rates = digs.filter((dig) => dig.jumps === jumps).map(({ twists }) => (winRate(twists, oneLight, jumps) + winRate(twists, oneLight, jumps)) / 2)
      return rates.reduce((a, b) => a + b) / rates.length
    }
    const [moon, ceres, jupiterMoons] = [1, 4, 6].map(rateAt)
    expect(moon).toBeGreaterThan(ceres + 0.05)
    expect(ceres).toBeGreaterThan(jupiterMoons)
  })

  it('gives more battery after every miss, until even guessing works', () => {
    expect(winRate([], guesser, 1, 15)).toBeGreaterThan(0.9)
  })

  it('can only be dug from the surface down', () => {
    const board = emptyBoard()
    expect(board[0].every((c) => reachable(board, c))).toBe(true)
    expect(reachable(board, board[1][3])).toBe(false)
    hit(board[0][3])
    expect(reachable(board, board[1][3])).toBe(true)
    expect(reachable(board, board[0][3])).toBe(false)
  })

  it('counts treasure on the four sides, found or not, and shows the count in every hole', () => {
    const board = emptyBoard()
    for (const c of [board[1][2], board[2][3], board[2][1]]) c.treasure = true
    expect(lights(board, board[1][3])).toBe(2)
    expect(lights(board, board[2][2])).toBe(3)
    hit(board[1][2])
    expect(lights(board, board[1][3])).toBe(2)
    hit(board[1][3])
    expect([board[1][2].scanned, board[1][3].scanned]).toEqual([false, true])
  })

  it('does not claim to know more than the lights say', () => {
    const board = emptyBoard()
    board[2][3].treasure = true
    board[1][3].scanned = true
    expect(workOut(board, 1).size).toBe(0)
    for (const c of [board[0][3], board[1][2], board[1][4]]) c.scanned = true
    expect(workOut(board, 1)).toEqual(new Set([board[2][3]]))
  })

  it('tough rock cracks, then breaks', () => {
    const cell = Object.assign(emptyBoard()[2][0], { kind: 'tough' })
    expect([hit(cell), cell.cracked, cell.open]).toEqual([false, true, false])
    expect(hit(cell)).toBe(true)
  })

  it('a boom box breaks everything around it, even tough rock and gas, but leaves other boxes to go off next', () => {
    const board = emptyBoard()
    const box = Object.assign(board[1][3], { kind: 'boom' })
    const next = Object.assign(board[1][4], { kind: 'boom' })
    board[2][3].kind = 'tough'
    board[2][2].kind = 'gas'
    const { broken, boxes } = blast(board, box)
    expect(broken).toHaveLength(8)
    expect(broken.every((c) => c.open)).toBe(true)
    expect(boxes).toEqual([next])
    expect(next.open).toBe(false)
  })

  it('gas fills up to three holes, but never covers found treasure', () => {
    const board = emptyBoard()
    board[0][2].treasure = true
    for (const c of board.flat()) c.open = true
    const filled = whoosh(board, board[1][3])
    expect(filled).toHaveLength(3)
    expect(filled).not.toContain(board[0][2])
    expect(filled.every((c) => !c.open && around(board, board[1][3]).includes(c))).toBe(true)
  })
})
