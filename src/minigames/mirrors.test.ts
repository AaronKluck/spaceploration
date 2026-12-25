import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { bounce, firstPart, isSolved, litBy, nextSpot, spotAt, tapSpot, trace, type Board, type Mirrors } from './mirrorBoard'
import { deal } from './mirrorDeal'
import { follower, guesser, oneStep, thinker, winRate, wins, type Player } from './mirrorPlayers'
import { solutions } from './mirrorThinking'

const GAMES = 400
const { puzzle } = places.mercury
const craters = puzzle.kind === 'mirrors' ? puzzle.craters : []

/** Wins every crater without losing one. */
const winsAll = (player: Player) => craters.every((mirrors) => wins(deal(mirrors), player))
const winRateAll = (player: Player) => Array.from({ length: GAMES }, () => winsAll(player)).filter(Boolean).length / GAMES

const board = (more: Partial<Board> = {}): Board => ({ entry: 2, mirrors: 2, rocks: new Set(), ice: new Set(), ...more })

describe('a whole mirror puzzle on Mercury', () => {
  it('starts small, and adds one mirror at a time', () => expect(craters).toEqual([1, 2, 3]))
  it('is always won by thinking', () => expect(winRateAll(thinker)).toBe(1))
  it('is lost by tapping at random', () => expect(winRateAll(guesser)).toBeLessThan(0.02))
  it('is nearly always lost by putting mirrors in the light without looking where it goes next', () => expect(winRateAll(follower)).toBeLessThan(0.05))
  it('is lost about half the time by only planning one mirror at a time', () => {
    expect(winRateAll(oneStep)).toBeGreaterThan(0.25)
    expect(winRateAll(oneStep)).toBeLessThan(0.75)
  })
})

describe.each([1, 2, 3, 4])('a crater with %i mirrors', (mirrors) => {
  it('is lost by tapping at random', () => expect(winRate(mirrors, guesser, GAMES)).toBeLessThan(mirrors === 1 ? 0.12 : 0.05))

  it('is dealt fairly', () => {
    for (let i = 0; i < GAMES; i++) {
      const { board, answer } = deal(mirrors)
      expect(isSolved(board, answer)).toBe(true)
      expect(answer.size).toBe(mirrors)
      expect(board.ice.size).toBe(Math.max(2, mirrors))
      expect(solutions(board, mirrors - 1)).toEqual([])
      expect([...answer.keys(), ...board.ice].some((s) => board.rocks.has(s))).toBe(false)
      expect([...answer.keys()].some((s) => board.ice.has(s))).toBe(false)
    }
  })

  it('can be built with taps', () => {
    const { board, answer } = deal(mirrors)
    let built: Mirrors = new Map()
    for (const [spot, turn] of answer) {
      built = tapSpot(board, built, spot)!
      if (turn === '/') built = tapSpot(board, built, spot)!
    }
    expect(built).toEqual(answer)
  })

  it('shows more of the way after every miss, and then where a mirror goes', () => {
    for (let misses = 0; misses < 6; misses++) {
      const { preview, hint, answer } = deal(mirrors, misses)
      expect(preview).toBe(1 + misses)
      expect(hint !== undefined && answer.has(hint)).toBe(misses >= mirrors)
    }
  })
})

describe('light', () => {
  it('bounces both ways off both sides of a mirror', () => {
    expect(bounce([0, 1], '\\')).toEqual([1, 0])
    expect(bounce([0, 1], '/')).toEqual([-1, 0])
    for (const turn of ['\\', '/'] as const) for (const way of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) expect(bounce(bounce(way, turn), turn)).toEqual(way)
  })

  it('goes straight, shines on ice, and stops at a rock', () => {
    const path = trace(board({ ice: new Set([spotAt(2, 1)]), rocks: new Set([spotAt(2, 3)]) }), new Map())
    expect(path.spots).toEqual([spotAt(2, 0), spotAt(2, 1), spotAt(2, 2)])
    expect(path.rock).toBe(spotAt(2, 3))
    expect(litBy(board({ ice: new Set([spotAt(2, 1), spotAt(5, 5)]) }), path)).toEqual([spotAt(2, 1)])
  })

  it('leaves at the edge', () => {
    const path = trace(board(), new Map([[spotAt(2, 2), '/']]))
    expect(path.spots.at(-1)).toBe(spotAt(0, 2))
    expect([path.way, path.rock]).toEqual([[-1, 0], undefined])
    expect(nextSpot(spotAt(0, 2), [-1, 0])).toBeUndefined()
  })

  it('can hit the same mirror twice, and still gets out', () => {
    // Around a square, back to the first mirror from the side.
    const mirrors: Mirrors = new Map([[spotAt(2, 1), '\\'], [spotAt(4, 1), '\\'], [spotAt(4, 3), '/'], [spotAt(2, 3), '\\']])
    const path = trace(board({ mirrors: 4 }), mirrors)
    expect(path.bounces).toHaveLength(5)
    expect(path.spots.at(-1)).toBe(spotAt(0, 1))
  })

  it('shows the thin light only up to the first mirror he has to think about', () => {
    const path = trace(board(), new Map([[spotAt(2, 2), '\\'], [spotAt(4, 2), '\\']]))
    expect(firstPart(path, 1).spots.at(-1)).toBe(spotAt(4, 2))
    expect(firstPart(path, 2)).toBe(path)
  })
})

describe('tapping a square', () => {
  it('puts a mirror down, turns it, and takes it away', () => {
    const spot = spotAt(1, 1)
    const once = tapSpot(board(), new Map(), spot)!
    const twice = tapSpot(board(), once, spot)!
    expect([once.get(spot), twice.get(spot), tapSpot(board(), twice, spot)!.size]).toEqual(['\\', '/', 0])
  })

  it('does nothing on rocks and ice, or without mirrors', () => {
    const b = board({ mirrors: 1, rocks: new Set([0]), ice: new Set([1]) })
    expect([tapSpot(b, new Map(), 0), tapSpot(b, new Map(), 1), tapSpot(b, new Map([[2, '/']]), 3)]).toEqual([undefined, undefined, undefined])
  })
})
