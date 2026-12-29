import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type Cover, type ShelterRules } from '../content/stops'
import { clearSquares, coveredBy, dark, fits, holes, isWon, moved, square, startOf, turned, type Board, type Piece, type Put, type State, type Turn, type Turns } from './shelterBoard'
import { deal, mayHelp, openingOf, stepsFor, type Deal } from './shelterDeal'
import { guesser, nestler, thinker, wins, type Player } from './shelterPlayers'
import { answers, looksLike, nextTurn } from './shelterThinking'

const { levels } = stops.alphaCentauri.imagined.puzzle as ShelterRules
const SHIELDS = levels.flatMap((covers, star) => covers.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 16
const PLAYS = 25

/** The same "random" numbers every time, so the tests never change their mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

/** Every test uses the same boards. */
const dealt = new Map<Cover, Deal[]>()
beforeAll(() => {
  const random = dice(11)
  for (const { rules } of SHIELDS) dealt.set(rules, Array.from({ length: DEALS }, () => deal(rules, random)))
}, 60_000)

/** How often a player wins who puts pieces down `goes` times as often as it takes. */
const winRate = (rules: Cover, player: Player, { goes = 1, helped = 0, plays = PLAYS } = {}): number => {
  const random = dice(5)
  const games = dealt.get(rules)!.flatMap((round) => Array.from({ length: plays }, () => wins(round, player, helped, goes * stepsFor(round, helped), random)))
  return games.filter(Boolean).length / games.length
}

describe.each(SHIELDS)('shield $number for star $star', ({ star, number, rules }) => {
  it('is always won by thinking it through, without a flare getting in', () => expect(winRate(rules, thinker, { plays: 1 })).toBe(1))

  it('is hardly ever won at once by putting pieces anywhere', () => expect(winRate(rules, guesser)).toBeLessThan(star === 1 && number === 1 ? 0.35 : 0.15), 20_000)

  it('is dealt fairly', () => {
    for (const { board, answer, turns } of dealt.get(rules)!) {
      expect(isWon(board, answer)).toBe(true)
      expect([board.pieces.length, answer.filter(Boolean).length, board.plants.size, turns]).toEqual([rules.pieces + (rules.extra ?? 0), rules.pieces, rules.plants ?? 0, rules.flipping ? 8 : rules.turning ? 4 : 1])
      expect(board.wide <= rules.size.wide && board.tall <= rules.size.tall).toBe(true)
      expect(board.pieces.some((a, i) => board.pieces.slice(i + 1).some((b) => looksLike({ squares: a.squares }, { squares: b.squares }, turns)))).toBe(false)
      expect(answer.every((put) => !put || put.turn < turns)).toBe(true)
    }
  })
})

describe('a whole run', () => {
  const run = (star: number, player: Player, goes: number) => levels[star - 1].reduce((chance, rules) => chance * winRate(rules, player, { goes, plays: 8 }), 1)

  // He may try as often as he likes, so guessing has to take too long to be any fun.
  it.each([1, 2, 3])('for star %i is hardly ever won by guessing, even with five times as many pieces', (star) => {
    expect(run(star, guesser, 5)).toBeLessThan(0.1)
  }, 30_000)

  it.each([1, 2, 3])('for star %i is rarely won at once by putting each piece where it fits best', (star) => {
    expect(run(star, nestler, 1)).toBeLessThan(0.15)
  }, 30_000)

  it('has more shields for more stars, and every star brings something new', () => {
    expect(levels.map((covers) => covers.length)).toEqual([3, 5, 7])
    expect(levels[0].some((c) => c.turning || c.flipping || c.extra || c.plants)).toBe(false)
    expect(levels[1].every((c) => c.turning && !c.flipping)).toBe(true)
    expect(levels[2].every((c) => c.flipping && !c.plants)).toBe(true)
  })

  it('has a flare that comes with the last piece, and help when he has tried a lot', () => {
    const [round] = dealt.get(levels[1][4])!
    expect([0, 1, 2, 3].map((helped) => stepsFor(round, helped))).toEqual([5, 4, 3, 2])
    expect([5, 19, 20].map((puts) => mayHelp(round, 0, puts))).toEqual([false, false, true])
    // He always does the last two himself.
    expect([1, 2, 3].map((helped) => mayHelp(round, helped, 99))).toEqual([true, true, false])
    for (const helped of [1, 3]) expect(answers(round.board, openingOf(round, helped), round.turns)).toHaveLength(1)
  })
})

describe('the rules', () => {
  const corner: Piece = { squares: [[0, 0], [0, 1], [1, 1]], clear: 0 }
  const line: Piece = { squares: [[0, 0], [1, 0], [2, 0]] }
  // Three across and two down.
  const board: Board = { wide: 3, tall: 2, frame: new Set([0, 1, 2, 10, 11, 12]), plants: new Set([0]), pieces: [corner, line] }
  const put = (state: State, piece: number, at: number, turn: Put['turn'] = 0): State => moved(state, piece, { at, turn })

  it('turns a piece to the right, and its clear square with it', () => {
    expect(turned(corner, 1).squares).toEqual([[1, 0], [0, 0], [0, 1]])
    expect(turned(corner, 2).squares).toEqual([[1, 1], [1, 0], [0, 0]])
    expect(coveredBy(corner, { at: square(1, 0), turn: 1 })).toEqual([2, 1, 11])
  })

  it('flips a piece over first, and then turns it', () => {
    expect(turned(corner, 4).squares).toEqual([[1, 0], [1, 1], [0, 1]])
    expect(turned(corner, 5).squares).toEqual([[1, 1], [0, 1], [0, 0]])
  })

  it('only turns or flips a piece if that looks different', () => {
    const square2: Piece = { squares: [[0, 0], [1, 0], [0, 1], [1, 1]] }
    const zigzag: Piece = { squares: [[0, 0], [1, 0], [1, 1], [2, 1]] }
    const taps = (piece: Piece, turns: Turns): number[] => {
      const seen: Turn[] = [0]
      for (let i = 0; i < 5; i++) seen.push(nextTurn(piece, seen[i], turns))
      return seen
    }
    expect(taps(square2, 8)).toEqual([0, 0, 0, 0, 0, 0])
    expect(taps(line, 8)).toEqual([0, 1, 0, 1, 0, 1])
    // It looks the same flipped over, so turning is enough.
    expect(taps({ squares: corner.squares }, 8)).toEqual([0, 1, 2, 3, 0, 1])
    expect(taps(zigzag, 8)).toEqual([0, 1, 4, 5, 0, 1])
    expect(taps(zigzag, 4)).toEqual([0, 1, 0, 1, 0, 1])
  })

  it('takes a piece only where the frame is open', () => {
    const state = put(startOf(board), 1, 0)
    expect(fits(board, state, 0, { at: 0, turn: 0 })).toBe(false)
    expect(fits(board, startOf(board), 0, { at: 2, turn: 0 })).toBe(false)
    expect(fits(board, startOf(board), 1, { at: 8, turn: 0 })).toBe(false)
    // A piece never gets in its own way.
    expect(fits(board, put(startOf(board), 0, 0), 0, { at: 1, turn: 0 })).toBe(true)
  })

  it('knows its holes, and which plants are in the dark', () => {
    const light = put(startOf(board), 0, 0)
    expect([holes(board, light), dark(board, light), [...clearSquares(board, light)]]).toEqual([[1, 2, 12], [], [0]])
    expect(dark(board, put(startOf(board), 1, 0))).toEqual([0])
  })

  it('is not won while a plant is in the dark', () => {
    const lines: Board = { ...board, pieces: [line, { ...line, clear: 0 }] }
    const wrong = put(put(startOf(lines), 0, 0), 1, 10)
    expect([holes(lines, wrong), isWon(lines, wrong)]).toEqual([[], false])
    expect(isWon(lines, put(put(startOf(lines), 1, 0), 0, 10))).toBe(true)
  })
})
