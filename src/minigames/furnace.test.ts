import { describe, expect, it } from 'vitest'
import type { Core } from '../content/stops'
import { dice } from './dice'
import { after, isWon, startOf, type Board, type Move, type State } from './furnaceBoard'
import { deal, read, written } from './furnaceDeal'
import { careful, chance, guesser, looker } from './furnacePlayers'
import { FurnaceMind } from './furnaceThinking'

const star = (text: string, goal: number, burps = 0): Board => read({ lanes: 0, deep: 3, stuff: [], goal, burps, spare: 0 }, text)
const go = (board: Board, ...moves: Move[]): State | undefined => moves.reduce<State | undefined>((state, move) => state && after(board, state, move)?.state, startOf(board))

describe('the rules', () => {
  it('squeezes two of the same into the next one, and gives the heat back', () => {
    const board = star('1 1 2', 3)
    const result = after(board, startOf(board), { from: 0, to: 1 })!
    expect([result.state.lanes, result.made, result.state.heat]).toEqual([[[], [2]], [2], 2])
  })

  it('squeezes on for as long as it can', () => {
    const board = star('1 321 0', 4)
    expect(after(board, startOf(board), { from: 0, to: 1 })!.made).toEqual([2, 3, 4])
  })

  it('takes heat for every other move, and for making iron', () => {
    expect(go(star('12 - 2', 3), { from: 0, to: 1 })!.heat).toBe(1)
    expect(go(star('5 5 1', 6), { from: 0, to: 1 })!.heat).toBe(0)
    expect(go(star('5 5 0', 6), { from: 0, to: 1 })).toBeUndefined()
  })

  it('never squeezes iron, and has no room for more than fit', () => {
    const board = star('6 6 121 2', 3)
    expect(after(board, startOf(board), { from: 0, to: 1 })!.made).toEqual([])
    expect(after(board, startOf(board), { from: 0, to: 2 })).toBeUndefined()
  })

  it('is won when everything but the lumps is one piece, and no lump can be burped out instead', () => {
    expect(isWon(star('3 6 0', 3), startOf(star('3 6 0', 3)))).toBe(true)
    const board = star('66 4 0', 6, 1)
    expect(isWon(board, go(board, { from: 0, to: 'out' })!)).toBe(false)
    expect(isWon(board, go(board, { from: 1, to: 'out' })!)).toBe(true)
    expect(go(board, { from: 1, to: 'out' }, { from: 0, to: 'out' })).toBeUndefined()
  })

  it('can write a star down and read it again', () => {
    const board = star('136 - 45 3', 6, 1)
    expect(star(written(board), 6, 1)).toEqual(board)
  })
})

describe('an easy star', () => {
  const rules: Core = { lanes: 4, deep: 3, stuff: [1, 1, 1, 1, 2, 2], goal: 4, spare: 1, least: 1, gentle: true }
  const random = dice(3)
  const boards = Array.from({ length: 20 }, () => deal(rules, random))

  it('is always won by squeezing what he can, away from the red crosses', () => {
    for (const board of boards) expect(chance(board, careful(looker))).toBeCloseTo(1)
  })

  it('is hardly ever won by moving things anywhere', () => {
    for (const board of boards) expect(chance(board, guesser)).toBeLessThanOrEqual(0.2)
  })

  it('has a way that works', () => {
    for (const board of boards) expect(isWon(board, go(board, ...new FurnaceMind(board).way(startOf(board)))!)).toBe(true)
  })
})
