import { describe, expect, it } from 'vitest'
import { GOLD, hiddenAt, isFree, isWon, RED, square, unhappy, type Board } from './gardenBoard'
import { answers, deal } from './gardenDeal'

/** A glimmer in the middle, a flower in the corner, and two trees with long shadows. */
const board: Board = { size: 4, rocks: [], wishes: new Map([[square(2, 2), 'glimmer'], [square(3, 3), 'flower']]), seeds: [2, 2] }

describe('the rules', () => {
  it('throws two shadows from every tree, as long as the tree says', () => {
    const state = [square(1, 1), undefined]
    expect([square(3, 1), square(1, 3), square(2, 2), square(1, 0)].map((at) => hiddenAt(board, state, at))).toEqual([GOLD, RED, 0, 0])
    expect(hiddenAt({ ...board, seeds: [1, 1] }, state, square(3, 1))).toBe(0)
  })

  it('is dark only where two shadows cross', () => {
    expect(unhappy(board, [square(0, 2), undefined])).toEqual([square(2, 2)])
    expect(isWon(board, [square(0, 2), square(2, 0)])).toBe(true)
    // That one also reaches the flower.
    expect(unhappy(board, [square(0, 2), square(2, 1)])).toEqual([])
    expect(unhappy(board, [square(3, 1), square(2, 1)])).toEqual([square(2, 2), square(3, 3)])
  })

  it('has one thing on every square', () => {
    expect([square(2, 2), square(0, 0), square(1, 0), square(4, 0)].map((at) => isFree(board, [square(0, 0)], at))).toEqual([false, false, true, false])
  })
})

it('only deals gardens that work, with no more ways than it says', () => {
  for (let i = 0; i < 30; i++) {
    const { board, answer } = deal({ size: 5, seeds: [1, 2, 3], rocks: 1, glimmers: 2, flowers: 2, ways: 2 })
    expect(isWon(board, answer)).toBe(true)
    expect(answers(board, 9).length).toBeLessThanOrEqual(2)
  }
})
