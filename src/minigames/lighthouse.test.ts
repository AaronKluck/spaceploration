import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type LighthouseRules } from '../content/stops'
import { after, beamsAt, isCaught, isLit, isWon, moved, SLICES, sliceOf, startOf, stepsFrom, type Deck } from './lighthouseBoard'
import { isFair, tryDeal } from './lighthouseDeal'
import { FIND, isGood } from './lighthouseFind'
import { chance, dodger, guesser, looker, planner, runner, type Player } from './lighthousePlayers'
import { wayFrom } from './lighthouseThinking'

const { levels } = stops.crab.imagined.puzzle as LighthouseRules
type Rules = (typeof levels)[number][number]
const ALL = levels.flatMap((decks, star) => decks.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 5
const TRIES = 3

/** The same "random" numbers every time, so the tests never change their mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

const dealt = new Map<Rules, Deck[]>()
beforeAll(() => {
  const random = dice(29)
  for (const { rules } of ALL) {
    const decks: Deck[] = Array.isArray(rules) ? rules.slice(0, DEALS) : []
    while (decks.length < DEALS) {
      const deck = !Array.isArray(rules) && tryDeal(rules, random)
      if (deck) decks.push(deck)
    }
    dealt.set(rules, decks)
  }
}, 90_000)

/** How often this player gets to the door, on one try. */
const rate = (rules: Rules, player: Player): number => dealt.get(rules)!.reduce((all, deck) => all + chance(deck, player), 0) / DEALS
/** And with all three tries. */
const winRate = (rules: Rules, player: Player): number => 1 - (1 - rate(rules, player)) ** TRIES

describe.each(ALL)('deck $number for star $star', ({ number, rules: made }) => {
  const rules = Array.isArray(made) ? FIND[number - 1] : made

  it('has a way that works, and it is as long as it should be', () => {
    for (const deck of dealt.get(made)!) {
      const way = wayFrom(deck, startOf(deck))!
      expect(way.length).toBeGreaterThanOrEqual(rules.steps[0])
      expect(way.length).toBeLessThanOrEqual(rules.steps[1])
      let state = startOf(deck)
      way.forEach((step, i) => {
        expect(isCaught(deck, state, step)).toBe(false)
        expect(isWon(deck, moved(state, step))).toBe(i === way.length - 1)
        state = after(state, step)
      })
    }
  })

  it('is hardly ever won by tapping anything, or by running straight to the door', () => {
    expect(winRate(made, guesser)).toBeLessThan(0.15)
    expect(winRate(made, runner)).toBeLessThan(0.05)
  }, 20_000)

  it('is dealt fairly', () => {
    for (const deck of dealt.get(made)!) {
      const first = startOf(deck)
      expect([deck.walls.length, deck.gaps.length, deck.carts.length]).toEqual([rules.walls, rules.gaps, rules.carts ?? 0])
      expect(new Set([...deck.walls, ...deck.gaps, ...deck.carts, deck.start, deck.door]).size).toBe(rules.walls + rules.gaps + (rules.carts ?? 0) + 2)
      expect(isLit(deck, first, deck.start)).toBe(false)
    }
  })
})

it('needs the shade of every wall that he can push, and another idea on every deck', () => {
  const found = levels[2] as Deck[][]
  expect(found.length).toBe(FIND.length)
  found.forEach((decks, i) => {
    expect(new Set(decks.map((deck) => JSON.stringify(deck))).size).toBeGreaterThan(9)
    for (const deck of decks) expect([isFair(deck), isGood(deck, FIND[i])]).toEqual([true, true])
  })
}, 60_000)

describe('a whole run', () => {
  const run = (star: number, player: Player): number => levels[star - 1].reduce((all, rules) => all * winRate(rules, player), 1)

  it('for one star is always won by somebody who looks one step ahead', () => {
    for (const rules of levels[0]) expect(rate(rules, looker)).toBeGreaterThan(0.99)
  })

  it('for one star is not won by only staying out of the light', () => expect(run(1, dodger)).toBeLessThan(0.2))

  it('for two stars takes more than looking one step ahead, but that often helps on every deck', () => {
    for (const rules of levels[1]) expect(rate(rules, looker)).toBeGreaterThan(0.1)
    expect(run(2, looker)).toBeLessThan(0.6)
    expect(run(2, dodger)).toBeLessThan(0.02)
  }, 20_000)

  it('for three stars takes a plan', () => {
    for (const player of [dodger, looker]) expect(run(3, player)).toBeLessThan(0.01)
  }, 20_000)

  it('gets harder with every star for somebody who thinks a few steps ahead', () => {
    for (const ahead of [3, 4]) {
      const [one, two, three] = [1, 2, 3].map((star) => run(star, planner(ahead)))
      expect([one > two, two > three * 3]).toEqual([true, true])
    }
  }, 30_000)
})

it('stops the light at a wall, and moves the shade with a wall that he pushes', () => {
  // The beam is in slice 0. A cart is in the middle ring, and he stands beside it.
  const deck: Deck = { rings: 3, beams: 1, beam: 0, start: SLICES + 11, door: SLICES * 2 + 6, walls: [], gaps: [], carts: [SLICES] }
  const first = startOf(deck)
  expect(beamsAt(deck, first.beam)).toEqual([0])
  expect([0, SLICES * 2].map((spot) => isLit(deck, first, spot))).toEqual([true, false])
  const push = stepsFrom(deck, first).find((step) => step.push)!
  expect(sliceOf(push.push!.to)).toBe(1)
  const next = after(first, push)
  expect(next.carts).toEqual([SLICES + 1])
  // Now the light has come around, and the shade is behind the wall again.
  expect(beamsAt(deck, next.beam)).toEqual([1])
  expect(isLit(deck, next, SLICES * 2 + 1)).toBe(false)
})
