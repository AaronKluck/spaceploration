import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type Field, type LavaRules } from '../content/stops'
import { dice } from './dice'
import { after, boardOf, cutOff, holds, hopsFrom, isWon, startOf, waiting, type Board, type State, type Stone } from './lavaBoard'
import { deal } from './lavaDeal'
import { chance, dodger, guesser, loner, looker, runner, type Player } from './lavaPlayers'
import { isTrap, LavaMind } from './lavaThinking'

const { levels } = stops.cancri.imagined.puzzle as LavaRules
const FIELDS = levels.flatMap((fields, star) => fields.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 24

const dealt = new Map<Field, Board[]>()
beforeAll(() => {
  const random = dice(11)
  for (const { rules } of FIELDS) dealt.set(rules, Array.from({ length: DEALS }, () => deal(rules, random)))
}, 60_000)

/** How often this player gets everybody home on one try. */
const odds = (rules: Field, player: Player): number => dealt.get(rules)!.reduce((sum, board) => sum + chance(board, player), 0) / DEALS
/** The same for a whole run, never losing once. */
const run = (star: number, player: Player): number => levels[star - 1].reduce((all, rules) => all * odds(rules, player), 1)

describe.each(FIELDS)('field $number for star $star', ({ rules }) => {
  it('can always be won, and has what it should have', () => {
    for (const board of dealt.get(rules)!) {
      const { stones } = board
      const count = (kind: Stone['kind']): number => stones.filter((stone) => stone.kind === kind).length
      expect(new LavaMind(board).canWin(startOf(board))).toBe(true)
      expect([stones.length, count('home'), count('thick'), count('jet'), waiting(board, startOf(board)).length]).toEqual([rules.stones + 1, 1, rules.thick ?? 0, rules.jets ?? 0, rules.babies])
    }
  })
})

describe('a whole run', () => {
  it('for one star is always won by the obvious way, without the red crosses', () => {
    for (const rules of levels[0]) for (const board of dealt.get(rules)!) expect(chance(board, looker)).toBeCloseTo(1)
  })

  it('for one star needs a look at the crosses', () => expect(run(1, runner)).toBeLessThan(0.1))

  it.each([[1, 0.01], [2, 1e-5], [3, 1e-9]])('for star %i is hardly ever won by hopping anywhere', (star, most) => expect(run(star, guesser)).toBeLessThan(most))

  it.each([[2, 0.03], [3, 0.001]])('for star %i takes more than looking one hop ahead', (star, most) => {
    expect(run(star, looker)).toBeLessThan(most)
    expect(run(star, dodger)).toBeLessThan(0.001)
  })

  it('for two stars is often won on every field by going to lonely stones first', () => {
    for (const rules of levels[1]) expect(odds(rules, loner)).toBeGreaterThan(0.4)
    expect(run(3, loner)).toBeLessThan(0.01)
  })

  it('brings something new with every star', () => {
    expect(levels.map((fields) => fields.length)).toEqual([3, 5, 7])
    expect(levels[0].some(({ thick, jets }) => thick || jets)).toBe(false)
    expect([levels[1].some(({ thick }) => thick), levels[1].some(({ jets }) => jets), levels[2].every(({ jets }) => jets)]).toEqual([true, false, true])
  })
})

describe('the rules', () => {
  /** `*` is the start, `b` a little one, `O` holds twice, `^` is a jet and `H` is home. */
  const field = (...rows: string[]): Board => {
    const stones = rows.flatMap((row, y) => [...row].flatMap((c, x): Stone[] => (c === '.' ? [] : [{ x, y, kind: c === 'H' ? 'home' : c === 'O' ? 'thick' : c === '^' ? 'jet' : 'thin', baby: c === 'b' }])))
    const at = rows.join('').replaceAll('.', '').indexOf('*')
    return boardOf(stones, at)
  }
  const go = (board: Board, ...taps: number[]): State =>
    taps.reduce((state, tap) => after(board, state, hopsFrom(board, state).find((hop) => hop.tap === tap)!), startOf(board))
  const taps = (board: Board, state: State): number[] => hopsFrom(board, state).map(({ tap }) => tap).sort()

  it('sinks every stone he hops off', () => {
    const board = field('*obH')
    expect(taps(board, go(board, 1))).toEqual([2])
    expect(isWon(board, go(board, 1, 2, 3))).toBe(true)
  })

  it('lets him go home only with everybody', () => {
    const board = field('*b', 'Ho')
    expect(taps(board, startOf(board))).toEqual([1])
    expect(taps(board, go(board, 1, 3))).toEqual([2])
  })

  it('has stones that hold twice', () => {
    const board = field('b.', 'O*', 'H.')
    expect(holds(board, startOf(board), 1)).toBe(2)
    const back = go(board, 1, 0, 1)
    expect([holds(board, back, 1), taps(board, back)]).toEqual([1, [3]])
  })

  it('has jets that throw him one stone on, but only if there is one', () => {
    const board = field('*^bH')
    expect(hopsFrom(board, startOf(board))).toEqual([{ tap: 1, to: 2 }])
    expect(hopsFrom(field('*^.', 'oH.'), startOf(field('*^.', 'oH.')))).toEqual([{ tap: 2, to: 2 }])
  })

  it('knows who is left behind', () => {
    const board = field('b*o', 'o.b', 'oHo')
    const right = hopsFrom(board, startOf(board)).find(({ tap }) => tap === 2)!
    expect(cutOff(board, startOf(board))).toEqual([])
    expect(isTrap(board, startOf(board), right)).toBe(true)
  })
})
