import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type ShadowRules, type Tower } from '../content/stops'
import { fits, isWon, moved, partsAt, picturesOf, startOf, turned, type Board, type Piece, type State } from './shadowBoard'
import { deal, movesFor, openingOf, SHINES, type Deal } from './shadowDeal'
import { guesser, looker, playLive, tallestFirst, thinker, type Player } from './shadowPlayers'
import { answers, looksLike, nextTurn } from './shadowThinking'

const { levels } = stops.kepler16.imagined.puzzle as ShadowRules
const TOWERS = levels.flatMap((towers, star) => towers.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 12
const PLAYS = 25

/** The same "random" numbers every time, so the tests never change their mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

/** Every test uses the same boards. */
const dealt = new Map<Tower, Deal[]>()
beforeAll(() => {
  const random = dice(11)
  for (const { rules } of TOWERS) dealt.set(rules, Array.from({ length: DEALS }, () => deal(rules, random)))
}, 60_000)

const rate = (rules: Tower, plays: number, play: (round: Deal, random: () => number) => boolean): number => {
  const random = dice(5)
  const games = dealt.get(rules)!.flatMap((round) => Array.from({ length: plays }, () => play(round, random)))
  return games.filter(Boolean).length / games.length
}

/** How often a player wins who builds everything first, and has this many tries. */
const winRate = (rules: Tower, player: Player, tries: number, plays = PLAYS): number =>
  rate(rules, plays, ({ board }, random) => Array.from({ length: tries }, () => isWon(board, player(board, random))).some(Boolean))

const liveRate = (rules: Tower, isCareless: boolean): number => rate(rules, PLAYS, (round, random) => playLive(round.board, movesFor(round), random, isCareless))

describe.each(TOWERS)('tower $number for star $star', ({ star, rules }) => {
  it('is always won by thinking it through', () => expect(winRate(rules, thinker, 1, 1)).toBe(1))

  it('is hardly ever won by putting pieces anywhere', () => {
    expect(star === 1 ? liveRate(rules, true) : winRate(rules, guesser, SHINES)).toBeLessThan(0.15)
  }, 20_000)

  it('has its tallest pieces where both pictures are the highest, as the ship says', () => {
    for (const { board, answer } of dealt.get(rules)!) {
      const tallest = answer.flatMap((put, i) => (put ? partsAt(board.pieces[i], put) : [])).filter(({ high }) => high === rules.tall)
      expect(tallest.length).toBeGreaterThan(0)
      for (const { x, y } of tallest) expect([board.gold[x], board.red[y]]).toEqual([rules.tall, rules.tall])
    }
  })

  it('is dealt fairly', () => {
    for (const { board, answer } of dealt.get(rules)!) {
      expect(isWon(board, answer)).toBe(true)
      expect([board.pieces.length, answer.filter(Boolean).length, board.taken.size]).toEqual([rules.kinds.length + (rules.extra ?? 0), rules.kinds.length, rules.taken ?? 0])
      expect(board.pieces.some((a, i) => board.pieces.slice(i + 1).some((b) => looksLike(a, b)))).toBe(false)
      expect(Math.max(...board.gold, ...board.red)).toBe(rules.tall)
    }
  })
})

describe('a whole run', () => {
  const chance = (rates: number[]): number => rates.reduce((all, one) => all * one, 1)

  it('for one star is easy for somebody who sees the shadows and looks one step ahead', () => {
    for (const rules of levels[0]) expect(liveRate(rules, false)).toBeGreaterThan(0.8)
  })

  it('is hardly ever won by guessing', () => {
    expect(chance(levels[0].map((rules) => liveRate(rules, true)))).toBeLessThan(0.01)
    for (const towers of levels.slice(1)) expect(chance(towers.map((rules) => winRate(rules, guesser, SHINES)))).toBeLessThan(0.01)
  }, 30_000)

  it('for three stars is rarely won with the first idea', () => {
    for (const rules of levels[2]) expect(winRate(rules, looker, 1)).toBeLessThan(0.35)
    expect(chance(levels[2].map((rules) => winRate(rules, looker, SHINES)))).toBeLessThan(0.05)
  }, 30_000)

  it('for two stars is won much more often by starting with the tallest piece', () => {
    const run = (player: Player): number => chance(levels[1].map((rules) => winRate(rules, player, SHINES)))
    expect(run(tallestFirst)).toBeGreaterThan(run(looker) * 2)
  }, 30_000)

  it('has more towers for more stars, and every star brings something new', () => {
    expect(levels.map((towers) => towers.length)).toEqual([3, 5, 7])
    expect(levels[0].some(({ taken, extra }) => taken || extra)).toBe(false)
    expect(levels[1].some(({ taken }) => taken) && !levels[1].some(({ extra }) => extra)).toBe(true)
    expect(levels[2].some(({ extra }) => extra) && levels[2].some(({ kinds }) => kinds.includes('corner'))).toBe(true)
  })

  it('helps with one piece after every sunset, but he always does the last ones', () => {
    const [round] = dealt.get(levels[2][4])!
    const placed = (sunsets: number): number => openingOf(round, sunsets).filter(Boolean).length
    expect([0, 1, 2, 9].map(placed)).toEqual([0, 1, 2, 2])
    const [first] = dealt.get(levels[0][0])!
    expect(openingOf(first, 9).filter(Boolean)).toHaveLength(1)
  })
})

describe('the rules', () => {
  const stairs: Piece = [{ x: 0, y: 0, high: 1 }, { x: 1, y: 0, high: 2 }]
  const post: Piece = [{ x: 0, y: 0, high: 2 }]
  // Stairs along the gold wall, and a post in the front corner.
  const board: Board = { size: 3, tall: 2, gold: [1, 2, 2], red: [2, 0, 2], pieces: [stairs, post], taken: new Set([4]) }
  const won: State = [{ x: 0, y: 0, turn: 0 }, { x: 2, y: 2, turn: 0 }]

  it('sees stairs from one sun, and only their highest step from the other', () => {
    expect(picturesOf(3, stairs)).toEqual({ gold: [1, 2, 0], red: [2, 0, 0] })
    expect(picturesOf(3, turned(stairs, 1))).toEqual({ gold: [2, 0, 0], red: [1, 2, 0] })
  })

  it('is won only when both pictures fit exactly', () => {
    expect(isWon(board, won)).toBe(true)
    expect(isWon(board, moved(won, 1, { x: 2, y: 1, turn: 0 }))).toBe(false)
    expect(isWon(board, startOf(board))).toBe(false)
    expect(answers(board, 9).every((state) => isWon(board, state))).toBe(true)
  })

  it('takes a piece only where the floor is free', () => {
    expect(fits(board, startOf(board), 1, { x: 1, y: 1, turn: 0 })).toBe(false)
    expect(fits(board, startOf(board), 0, { x: 2, y: 0, turn: 0 })).toBe(false)
    expect(fits(board, won, 1, { x: 1, y: 0, turn: 0 })).toBe(false)
    // A piece never gets in its own way.
    expect(fits(board, won, 0, { x: 1, y: 0, turn: 0 })).toBe(true)
  })

  it('only turns a piece if that looks different', () => {
    expect(nextTurn(post, 0)).toBe(0)
    expect(nextTurn(stairs, 0)).toBe(1)
    expect(nextTurn([{ x: 0, y: 0, high: 1 }, { x: 1, y: 0, high: 1 }], 1)).toBe(2)
  })
})
