import { describe, expect, it } from 'vitest'
import { frosty, ICE, newBoard, nextIce, reachable } from './digBoard'

describe('dig board', () => {
  it('always hides the right amount of ice, below the surface and spread out', () => {
    for (let i = 0; i < 500; i++) {
      const board = newBoard()
      expect(board.flat().filter((c) => c.ice)).toHaveLength(ICE)
      expect(board[0].some((c) => c.ice)).toBe(false)
      for (const row of board) row.forEach((c, x) => expect(c.ice && row[x + 1]?.ice).toBeFalsy())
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

  it('shows frost beside ice, and points at ice that is left', () => {
    const board = newBoard()
    const ice = nextIce(board)!
    expect(frosty(board, board[ice.row - 1][ice.col])).toBe(true)
    for (const c of board.flat()) c.open = true
    expect(nextIce(board)).toBeUndefined()
  })
})
