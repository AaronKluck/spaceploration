import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type Core, type FurnaceRules } from '../content/stops'
import { dice } from './dice'
import { after, isWon, movesFrom, startOf, type Board, type Move, type State } from './furnaceBoard'
import { deal, read, written } from './furnaceDeal'
import { careful, chance, guesser, layerer, looker, type Player } from './furnacePlayers'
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

  it('is over without flames when the last squeezes lead nowhere, but not while they can still win', () => {
    const isStuck = (text: string, goal: number): boolean => new FurnaceMind(star(text, goal)).isStuck(startOf(star(text, goal)))
    expect(movesFrom(star('121 2 2 0', 4), startOf(star('121 2 2 0', 4))).length).toBeGreaterThan(0)
    expect([isStuck('121 2 2 0', 4), isStuck('121 2 2 6', 4), isStuck('2 2 0', 3)]).toEqual([true, false, false])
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

const { levels } = stops.betelgeuse.imagined.puzzle as FurnaceRules
const LEVELS = levels.flatMap((cores, star) => cores.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 8

/** Every test uses the same boards. */
const dealt = new Map<Core, Board[]>()
beforeAll(() => {
  const random = dice(11)
  for (const { rules } of LEVELS) dealt.set(rules, rules.made?.map((text) => read(rules, text)) ?? Array.from({ length: DEALS }, () => deal(rules, random)))
}, 60_000)

const rate = (rules: Core, player: Player): number => dealt.get(rules)!.reduce((sum, board) => sum + chance(board, player), 0) / dealt.get(rules)!.length
const run = (cores: Core[], player: Player): number => cores.reduce((all, rules) => all * rate(rules, player), 1)

describe.each(LEVELS)('level $number for star $star', ({ star, rules }) => {
  it('is always won by thinking it through, and hardly ever by moving things anywhere', () => {
    expect(rate(rules, careful(looker))).toBeCloseTo(1)
    // The hand shows how to do the very first one.
    if (!rules.covered) expect(rate(rules, guesser)).toBeLessThan(star === 1 ? 0.2 : 0.12)
  }, 30_000)

  it('is dealt fairly', () => {
    const all = [...rules.stuff, ...Array<number>(rules.lumps ?? 0).fill(6)].sort()
    for (const board of dealt.get(rules)!) {
      expect(board.lanes.flat().sort()).toEqual(all)
      expect([board.lanes.length, board.goal, board.burps]).toEqual([rules.lanes, rules.goal, rules.burps ?? 0])
      expect(Math.max(...board.lanes.map((lane) => lane.length))).toBeLessThanOrEqual(rules.deep)
    }
  })
})

describe('a whole run', () => {
  it('is never won by moving things anywhere', () => {
    for (const cores of levels) expect(run(cores, guesser)).toBeLessThan(0.01)
  }, 30_000)

  it('gets harder for somebody who looks one step ahead', () => {
    const [one, two, three] = levels.map((cores) => run(cores, looker))
    expect(one).toBeGreaterThan(0.4)
    expect(two).toBeLessThan(0.05)
    expect(three).toBeLessThan(0.001)
  }, 30_000)

  it('is much easier for two stars with the trick, but not for three', () => {
    for (const rules of levels[1]) expect(rate(rules, layerer)).toBeGreaterThan(0.7)
    expect(run(levels[2], layerer)).toBeLessThan(0.01)
  }, 30_000)

  it('has more levels for more stars, and every star brings something new', () => {
    expect(levels.map((cores) => cores.length)).toEqual([3, 5, 7])
    expect(levels[0].some(({ lumps, burps }) => lumps || burps)).toBe(false)
    expect(levels[1].some(({ lumps }) => lumps) && !levels[1].some(({ burps }) => burps)).toBe(true)
    expect(levels[2].some(({ burps }) => burps) && levels[2].at(-1)!.goal).toBe(6)
  })

  it('starts with one where he has to move something out of the way, and then the next move is a squeeze', () => {
    for (const board of dealt.get(levels[0][0])!) {
      const start = startOf(board)
      expect(movesFrom(board, start).some((move) => after(board, start, move)!.made.length)).toBe(false)
      const next = after(board, start, new FurnaceMind(board).best(start)!)!.state
      expect(after(board, next, new FurnaceMind(board).best(next)!)!.made.length).toBeGreaterThan(0)
    }
  })
})
