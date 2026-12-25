import { describe, expect, it } from 'vitest'
import type { DigTwist } from '../content/place'
import { places } from '../content/places'
import { blast, calmGas, gasLeft, hit, nearTreasure, TREASURES, newBoard, nextTreasure, reachable, whoosh, type Board, type Cell } from './digBoard'

const MIXES: DigTwist[][] = [[], ['tough'], ['boom'], ['gas'], ['tough', 'boom'], ['tough', 'gas'], ['boom', 'gas'], ['tough', 'boom', 'gas']]
const count = (board: Board, kind: Cell['kind']) => board.flat().filter((c) => c.kind === kind).length
const beside = (a: Cell, b: Cell) => a !== b && Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1
const pick = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]

/** Plays like the real game until all the treasure is found. Returns how many taps it took. */
function play(board: Board, choose: (choices: Cell[]) => Cell): number {
  let whooshes = 0
  for (let taps = 0; taps < 200; taps++) {
    if (!nextTreasure(board)) return taps
    const cell = choose(board.flat().filter((c) => reachable(board, c)))
    if (cell.kind === 'boom') {
      const boxes = [cell]
      while (boxes.length) boxes.push(...blast(board, boxes.pop()!).boxes)
    } else if (hit(cell) && cell.kind === 'gas') {
      whoosh(board, cell)
      calmGas(board, ++whooshes)
    }
  }
  return Infinity
}

describe('dig board', () => {
  it('always hides the right amount of treasure, below the surface and spread out', () => {
    for (let i = 0; i < 500; i++) {
      const board = newBoard(pick(MIXES))
      expect(board.flat().filter((c) => c.treasure)).toHaveLength(TREASURES)
      expect(board[0].some((c) => c.treasure)).toBe(false)
      for (const row of board) row.forEach((c, x) => expect(c.treasure && row[x + 1]?.treasure).toBeFalsy())
    }
  })

  it('can only be dug from the surface down', () => {
    const board = newBoard()
    expect(board[0].every((c) => reachable(board, c))).toBe(true)
    expect(reachable(board, board[1][3])).toBe(false)
    board[0][3].open = true
    expect(reachable(board, board[1][3])).toBe(true)
    expect(reachable(board, board[0][3])).toBe(false)
  })

  it('shows frost beside treasure, and points at treasure that is left', () => {
    const board = newBoard()
    const treasure = nextTreasure(board)!
    expect(nearTreasure(board, board[treasure.row - 1][treasure.col])).toBe(true)
    for (const c of board.flat()) c.open = true
    expect(nextTreasure(board)).toBeUndefined()
  })
})

describe('dig twists', () => {
  it('are not there unless a place asks for them', () => {
    expect(count(newBoard(), 'plain')).toBe(newBoard().flat().length)
    expect(places.moon.dig.twists).toBeUndefined()
    expect(places.mars.dig.twists).toEqual(['tough'])
  })

  it('never sit on the surface, and boom boxes and gas never hide treasure', () => {
    for (let i = 0; i < 500; i++) {
      const board = newBoard(['tough', 'boom', 'gas'])
      expect(board[0].every((c) => c.kind === 'plain')).toBe(true)
      expect(count(board, 'boom')).toBe(3)
      expect(count(board, 'gas')).toBeGreaterThan(0)
      expect(board.flat().some((c) => c.treasure && (c.kind === 'boom' || c.kind === 'gas'))).toBe(false)
    }
  })

  it('tough rock cracks, then breaks', () => {
    const cell = newBoard(['tough'])[2][0]
    expect([hit(cell), cell.cracked, cell.open]).toEqual([false, true, false])
    expect(hit(cell)).toBe(true)
  })

  it('a boom box breaks everything around it, even tough rock and gas, but leaves other boxes to go off next', () => {
    const board = newBoard()
    const box = Object.assign(board[1][3], { kind: 'boom', treasure: false })
    const next = Object.assign(board[1][4], { kind: 'boom', treasure: false })
    board[2][3].kind = 'tough'
    board[2][2].kind = 'gas'
    const { broken, boxes } = blast(board, box)
    expect(broken).toHaveLength(8)
    expect(broken.every((c) => c.open)).toBe(true)
    expect(boxes).toEqual([next])
    expect(next.open).toBe(false)
  })

  it('gas fills up to three holes, never on top of found treasure, and runs out after two whooshes', () => {
    const board = newBoard()
    for (const c of board.flat()) Object.assign(c, { open: true, treasure: false })
    board[0][2].treasure = true
    const filled = whoosh(board, board[1][3])
    expect(filled).toHaveLength(3)
    expect(filled).not.toContain(board[0][2])
    expect(filled.every((c) => !c.open && beside(c, board[1][3]))).toBe(true)

    const other = newBoard(['gas'])
    expect(calmGas(other, 1)).toEqual([])
    calmGas(other, 2)
    expect(count(other, 'gas')).toBe(0)
    expect(gasLeft(other)).toBe(false)
  })
})

describe('every board can be finished', () => {
  /** The worst way to play: into every gas block he can reach. */
  const gasFirst = (choices: Cell[]) => choices.find((c) => c.kind === 'gas') ?? pick(choices)

  it.each(MIXES.map((twists) => [twists.join(' + ') || 'plain', twists] as const))('%s', (_, twists) => {
    for (let i = 0; i < 300; i++) {
      expect(play(newBoard(twists), pick)).toBeLessThan(100)
      expect(play(newBoard(twists), gasFirst)).toBeLessThan(100)
    }
  })

  it('without ever touching a gas block', () => {
    for (let i = 0; i < 500; i++) {
      expect(play(newBoard(['tough', 'gas']), (choices) => pick(choices.filter((c) => c.kind !== 'gas')))).toBeLessThan(100)
    }
  })
})
