import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import type { IceBoard } from '../content/place'
import { LEVELS_FOR } from './puzzleStars'
import { afterSteps, afterThrow, chunksOn, flyFrom, hit, isClear, LANES, laneOf, slotOf, SLOTS, spotAt, TURN, turned, turnedSpot, winners, type Board, type Thing } from './ringBoard'
import { deal } from './ringDeal'
import { showsStart, stepsShown } from './ringHelp'
import { crasher, glancer, guesser, looker, thinker, winRate, type Player } from './ringPlayers'
import { RingPeek } from './ringPeek'
import { polar, wayOf } from './ringPlaces'

const { puzzle } = places.saturn as { puzzle: { levels: IceBoard[][] } }
const { levels } = puzzle
const board = (...things: [lane: number, slot: number, thing: Thing][]): Board => new Map(things.map(([lane, slot, thing]) => [spotAt(lane, slot), thing]))
/** The same boards for every player, because dealing them takes the most time. */
const dealt = new Map(levels.flat().map((rules) => [rules, Array.from({ length: 40 }, () => deal(rules))]))

describe('a chunk that breaks', () => {
  it('throws a piece each way, and each one breaks the next chunk it meets', () => {
    const { waves, after } = hit(board([1, 3, 'cracked'], [1, 7, 'cracked'], [2, 8, 'cracked'], [0, 3, 'solid']), spotAt(1, 3))
    expect(waves[0].breaks).toEqual([spotAt(1, 3)])
    expect(waves[1].breaks).toEqual([spotAt(1, 7)])
    expect(waves[1].cracks).toEqual([spotAt(0, 3)])
    expect([...after]).toEqual([[spotAt(2, 8), 'cracked'], [spotAt(0, 3), 'cracked']])
  })
  it('hits a chunk from both sides at once if it is alone with it in its lane', () => {
    const { after } = hit(board([1, 0, 'cracked'], [1, 5, 'solid']), spotAt(1, 0))
    expect(isClear(after)).toBe(true)
  })
  it('loses pieces to Saturn and to space', () => {
    const one = board([0, 4, 'cracked'])
    expect(flyFrom(one, spotAt(0, 4), 'in').gone).toBe('saturn')
    expect(flyFrom(one, spotAt(0, 4), 'out').gone).toBe('space')
  })
  it('sends a piece all the way around an empty lane, and no farther', () => {
    const { path, hits } = flyFrom(new Map(), spotAt(1, 4), 'left')
    expect([path.length, path.at(-1), hits]).toEqual([SLOTS, spotAt(1, 4), undefined])
  })
  it('bounces pieces off moons, which never break', () => {
    const it = board([1, 2, 'moon'], [1, 4, 'cracked'], [1, 9, 'cracked'])
    const piece = flyFrom(new Map([...it].filter(([spot]) => spot !== spotAt(1, 4))), spotAt(1, 4), 'left')
    expect(piece.path).toContain(spotAt(1, 2))
    expect(piece.hits).toBe(spotAt(1, 9))
    const { after } = hit(it, spotAt(1, 4))
    expect([...after]).toEqual([[spotAt(1, 2), 'moon']])
  })
  it('does not bounce between two moons forever', () => {
    const stuck = flyFrom(board([1, 2, 'moon'], [1, 6, 'moon']), spotAt(1, 4), 'left')
    expect([stuck.hits, stuck.gone]).toEqual([undefined, undefined])
  })
})

describe('the dotted lines', () => {
  const it3 = board([1, 0, 'cracked'], [1, 5, 'solid'], [0, 5, 'solid'], [0, 9, 'cracked'])
  it('show the board after some steps, and after enough of them everything', () => {
    const { waves, after } = hit(it3, spotAt(1, 0))
    expect(afterSteps(it3, waves, 0).size).toBe(3)
    expect([...afterSteps(it3, waves, Infinity)]).toEqual([...after])
    for (let steps = 1; steps < waves.length; steps++) expect(afterSteps(it3, waves, steps).size).toBeLessThanOrEqual(afterSteps(it3, waves, steps - 1).size)
  })
  it('show less with every star, and more after a lost board', () => {
    expect([1, 2, 3].map((stars) => stepsShown(stars, 0))).toEqual([Infinity, 3, 2])
    expect([0, 1, 2, 3].map((lost) => stepsShown(3, lost))).toEqual([2, 3, 4, 4])
  })
  it('get help from a yellow ring when they cannot show any more', () => {
    expect([0, 1].map((lost) => showsStart(1, lost))).toEqual([false, true])
    expect([2, 3].map((lost) => showsStart(2, lost))).toEqual([false, true])
  })
})

describe('turning rings', () => {
  it('go faster close to Saturn', () => expect(TURN).toEqual([...TURN].sort((a, b) => b - a)))
  it('keep everything in its lane', () => {
    for (let spot = 0; spot < LANES * SLOTS; spot++) {
      expect(laneOf(turnedSpot(spot))).toBe(laneOf(spot))
      expect((slotOf(turnedSpot(spot)) - slotOf(spot) + SLOTS) % SLOTS).toBe(TURN[laneOf(spot)])
    }
    expect(turned(board([0, 11, 'solid'])).get(spotAt(0, 2))).toBe('solid')
  })
})

it('draws the way of a piece as an unbroken line', () => {
  for (const way of ['left', 'right', 'in', 'out'] as const) {
    const line = wayOf(flyFrom(new Map(), spotAt(1, 0), way))
    expect(line[0]).toEqual(polar(spotAt(1, 0)))
    for (let i = 1; i < line.length; i++) expect(Math.hypot(line[i].r - line[i - 1].r, (line[i].a - line[i - 1].a) * line[i].r)).toBeLessThan(0.13)
  }
})

it('has a short run for one star, and long ones for two and three', () => expect(levels.map((boards) => boards.length)).toEqual([4, LEVELS_FOR[2], LEVELS_FOR[3]]))

describe.each(levels.flat().map((rules) => [JSON.stringify(rules).replace(/["{}]/g, ''), rules] as const))('a board with %s', (_, rules) => {
  const { throws, chunks, solid, moons = 0, turning = false, crossing, bigFirst } = rules
  it('needs all its snowballs, and can always be cleared', () => {
    for (const { board, answer } of dealt.get(rules)!) {
      expect(board.size).toBe(chunks + moons)
      expect([...board.values()].filter((thing) => thing === 'solid')).toHaveLength(solid)
      expect(answer).toHaveLength(throws)
      expect(isClear(answer.reduce((now, spot) => afterThrow(now, spot, turning), board))).toBe(true)
      if (throws > 1) expect(winners(board, throws - 1, turning)).toEqual([])
    }
  })
  it('is always won by following the chains, and mostly lost otherwise', () => {
    const rate = (player: Player) => winRate(dealt.get(rules)!, player)
    expect(rate(thinker)).toBe(1)
    expect(rate(guesser)).toBeLessThan(throws > 1 ? 0.25 : 0.45)
    // The first board teaches him to look at the lines, so there it is enough.
    if (!crossing) expect(rate(glancer)).toBeLessThan(0.15)
    // With one snowball, the biggest crash is the answer.
    if (bigFirst) expect(rate(crasher)).toBe(1)
    else if (throws > 1) expect(rate(crasher)).toBeLessThan(0.1)
  })
})

it('starts with a board that needs pieces to fly in and out to the other rings', () => {
  for (const { board, answer } of dealt.get(levels[0][0])!) {
    const [{ pieces }] = hit(board, answer[0]).waves
    const other = pieces.filter(({ hits }) => hits !== undefined && laneOf(hits) !== laneOf(answer[0]))
    expect(other.map(({ way }) => way)).toEqual(['out', 'in'])
    expect(winners(board, 1)).toEqual(answer)
  }
})

/** Milliseconds. Seven boards take a while on a busy computer. */
const SLOW = 30_000

describe.each(levels.map((boards, i) => ({ stars: i + 1, boards })))('a whole run for $stars stars', ({ stars, boards }) => {
  /** Every board has to be won, so the chances multiply. */
  const rate = (player: Player) => boards.reduce((all, rules) => all * winRate(dealt.get(rules)!, player, 20), 1)
  it('is always won by thinking', () => expect(rate(thinker)).toBe(1), SLOW)
  it('is hardly ever won by throwing at anything', () => expect(rate(guesser)).toBeLessThan(0.03), SLOW)
  it('is hardly ever won by only looking at the first pieces', () => expect(rate(glancer)).toBeLessThan(0.02), SLOW)
  it('is won by believing the dotted lines with one star, and hardly ever with more', () => {
    const lucky = rate(looker(stepsShown(stars, 0)))
    if (stars === 1) expect(lucky).toBe(1)
    else expect(lucky).toBeLessThan(0.02)
  }, SLOW)
})

it('counts moons as no work', () => expect(chunksOn(board([0, 0, 'moon']))).toEqual([]))

it('turns the rings to the next turn and stays there, until he switches it off', () => {
  const peek = new RingPeek()
  const after = (seconds: number) => {
    let turn = 0
    for (let i = 0; i < seconds * 60; i++) turn = peek.update(1 / 60)
    return [turn, peek.isThere]
  }
  expect(after(1)).toEqual([0, true])
  peek.isOn = true
  expect(after(0.5)[1]).toBe(false)
  expect([after(1), after(20)]).toEqual([[1, true], [1, true]])
  peek.isOn = false
  expect(after(2)).toEqual([0, true])
})
