import { describe, expect, it } from 'vitest'
import { nearTreasure, TREASURES, newBoard, nextTreasure, reachable } from './digBoard'

describe('dig board', () => {
  it('always hides the right amount of treasure, below the surface and spread out', () => {
    for (let i = 0; i < 500; i++) {
      const board = newBoard()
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
