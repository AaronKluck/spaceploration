import { describe, expect, it } from 'vitest'
import type { Crater } from '../content/place'
import { places } from '../content/places'
import { bounce, firstPart, isSolved, litBy, nextSpot, spotAt, tapSpot, trace, type Board, type Mirrors } from './mirrorBoard'
import { deal, needsEveryBeam, showsWholeWay } from './mirrorDeal'
import { follower, guesser, looker, oneStep, thinker, winRate, wins, type Player } from './mirrorPlayers'
import { followsIce, solutions } from './mirrorThinking'
import { LEVELS_FOR } from './puzzleStars'

const GAMES = 400
const { puzzle } = places.mercury
const levels = puzzle.kind === 'mirrors' ? puzzle.levels : []

/** Wins every crater without losing one. */
const winsAll = (craters: Crater[], player: Player) => craters.every((crater) => wins(deal(crater), player))
const winRateAll = (craters: Crater[], player: Player) => Array.from({ length: GAMES }, () => winsAll(craters, player)).filter(Boolean).length / GAMES

const board = (more: Partial<Board> = {}): Board => ({ entry: 2, mirrors: 2, rocks: new Set(), ice: new Set(), stuck: new Map(), halves: new Map(), ...more })

describe.each(levels.map((craters, i) => ({ stars: i + 1, craters })))('the mirrors on Mercury, for $stars stars', ({ stars, craters }) => {
  it('takes as many craters as in every other puzzle', () => expect(craters).toHaveLength({ 1: 3, ...LEVELS_FOR }[stars]!))
  it('never needs fewer mirrors than in the crater before', () => expect(craters).toEqual([...craters].sort((a, b) => a.mirrors - b.mirrors)))
  it('starts with one mirror and only the new thing', () => expect(craters[0]).toEqual({ 1: { mirrors: 1 }, 2: { mirrors: 1, stuck: 1 }, 3: { mirrors: 1, halves: 1 } }[stars]))
  it('is always won by thinking', () => expect(winRateAll(craters, thinker)).toBe(1))
  it('is lost by tapping at random', () => expect(winRateAll(craters, guesser)).toBeLessThan(0.02))
  it('is nearly always lost by putting mirrors in the light without looking where it goes next', () => expect(winRateAll(craters, follower)).toBeLessThan(0.05))
  it.runIf(stars === 2)('is lost less often by looking at the thin light before every flash', () => expect(winRateAll(craters, looker)).toBeGreaterThan(0.18))
  it.runIf(stars === 1)('is always won by a beginner who sends the light to more ice with every mirror', () => expect(winRateAll(craters, oneStep)).toBe(1))
  it.runIf(stars > 1)('is usually lost by only planning one mirror at a time without looking', () => {
    expect(winRateAll(craters, oneStep)).toBeGreaterThan(0.01)
    expect(winRateAll(craters, oneStep)).toBeLessThan(0.25)
  })
})

describe.each([{ mirrors: 1 }, ...levels.flat()])('a crater with %o', (crater) => {
  const { mirrors, stuck = 0, halves = 0, gentle } = crater
  it('is lost by tapping at random', () => expect(winRate(crater, guesser, GAMES)).toBeLessThan(mirrors === 1 ? 0.12 : 0.05))

  it('is dealt fairly', () => {
    for (let i = 0; i < GAMES; i++) {
      const { board, answer } = deal(crater)
      expect(isSolved(board, answer)).toBe(true)
      expect([answer.size, board.stuck.size, board.halves.size]).toEqual([mirrors, stuck, halves])
      expect(board.ice.size).toBe(Math.max(2, mirrors) + halves)
      expect(solutions(board, mirrors - 1)).toEqual([])
      if (gentle) expect(followsIce(board)).toBe(true)
      const pieces = [...answer.keys(), ...board.ice, ...board.rocks, ...board.stuck.keys(), ...board.halves.keys()]
      expect(new Set(pieces).size).toBe(pieces.length)
    }
  })

  it('has ice at the end of every beam of light', () => {
    for (let i = 0; i < GAMES; i++) {
      const { board, answer } = deal(crater)
      const light = trace(board, answer)
      expect(light.length).toBeGreaterThan(halves)
      expect(needsEveryBeam(board, light)).toBe(true)
    }
  })

  it('can be built with taps', () => {
    const { board, answer } = deal(crater)
    let built: Mirrors = new Map()
    for (const [spot, turn] of answer) {
      built = tapSpot(board, built, spot)!
      if (turn === '/') built = tapSpot(board, built, spot)!
    }
    expect(built).toEqual(answer)
  })

  it('shows more of the way after every miss, and then where a mirror goes', () => {
    for (let misses = 0; misses < 6; misses++) {
      const { preview, hint, answer } = deal(crater, misses)
      expect(preview).toBe(1 + misses)
      expect(hint !== undefined && answer.has(hint)).toBe(misses >= mirrors)
    }
  })
})

it('shows the whole way for one and two stars, but not for three', () => expect([1, 2, 3].map(showsWholeWay)).toEqual([true, true, false]))
it('shows where a mirror goes after the first miss, if he already sees the whole way', () => {
  const deals = [0, 1, 2].map((misses) => deal({ mirrors: 3 }, misses, true))
  expect(deals.map(({ preview, hint, answer }) => [preview, hint !== undefined && answer.has(hint)])).toEqual([[Infinity, false], [Infinity, true], [Infinity, true]])
})

describe('light', () => {
  it('bounces both ways off both sides of a mirror', () => {
    expect(bounce([0, 1], '\\')).toEqual([1, 0])
    expect(bounce([0, 1], '/')).toEqual([-1, 0])
    for (const turn of ['\\', '/'] as const) for (const way of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) expect(bounce(bounce(way, turn), turn)).toEqual(way)
  })

  it('goes straight, shines on ice, and stops at a rock', () => {
    const [path] = trace(board({ ice: new Set([spotAt(2, 1)]), rocks: new Set([spotAt(2, 3)]) }), new Map())
    expect(path.spots).toEqual([spotAt(2, 0), spotAt(2, 1), spotAt(2, 2)])
    expect(path.rock).toBe(spotAt(2, 3))
    expect(litBy(board({ ice: new Set([spotAt(2, 1), spotAt(5, 5)]) }), [path])).toEqual([spotAt(2, 1)])
  })

  it('leaves at the edge', () => {
    const [path] = trace(board(), new Map([[spotAt(2, 2), '/']]))
    expect(path.spots.at(-1)).toBe(spotAt(0, 2))
    expect([path.way, path.rock]).toEqual([[-1, 0], undefined])
    expect(nextSpot(spotAt(0, 2), [-1, 0])).toBeUndefined()
  })

  it('can hit the same mirror twice, and still gets out', () => {
    // Around a square, back to the first mirror from the side.
    const mirrors: Mirrors = new Map([[spotAt(2, 1), '\\'], [spotAt(4, 1), '\\'], [spotAt(4, 3), '/'], [spotAt(2, 3), '\\']])
    const [path] = trace(board({ mirrors: 4 }), mirrors)
    expect(path.bounces).toHaveLength(5)
    expect(path.spots.at(-1)).toBe(spotAt(0, 1))
  })

  it('shows the thin light only up to the first mirror he has to think about', () => {
    const [path] = trace(board(), new Map([[spotAt(2, 2), '\\'], [spotAt(4, 2), '\\']]))
    expect(firstPart([path], 1)[0].spots.at(-1)).toBe(spotAt(4, 2))
    expect(firstPart([path], 2)).toEqual([path])
  })

  it('bounces off a stuck mirror', () => expect(trace(board({ stuck: new Map([[spotAt(2, 2), '\\']]) }), new Map())[0].spots.at(-1)).toBe(spotAt(5, 2)))

  it('goes both ways at a half mirror', () => {
    const light = trace(board({ halves: new Map([[spotAt(2, 2), '\\']]) }), new Map([[spotAt(4, 2), '\\']]))
    expect(light.map(({ spots }) => spots.at(-1))).toEqual([spotAt(2, 5), spotAt(4, 5)])
    expect(light[1].before).toEqual({ steps: 2, bounces: 1 })
    // The thin light stops at the half mirror, then at the next mirror of each beam.
    expect(firstPart(light, 0).map(({ spots }) => spots.at(-1))).toEqual([spotAt(2, 2)])
    expect(firstPart(light, 1).map(({ spots }) => spots.at(-1))).toEqual([spotAt(2, 5), spotAt(4, 2)])
  })

  it('never goes around forever, even inside a ring of mirrors', () => {
    const ring: Mirrors = new Map([[spotAt(4, 1), '\\'], [spotAt(4, 3), '/'], [spotAt(2, 3), '\\']])
    for (const turn of ['\\', '/'] as const) expect(trace(board({ mirrors: 3, halves: new Map([[spotAt(2, 1), turn]]) }), ring).length).toBeLessThan(5)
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
