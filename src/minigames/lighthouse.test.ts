import { beforeAll, describe, expect, it } from 'vitest'
import { stops, type DeckRules, type LighthouseRules } from '../content/stops'
import { after, beamsAt, isCaught, isLit, isWon, moved, SLICES, sliceOf, startOf, stepsFrom, type Deck } from './lighthouseBoard'
import { tryDeal } from './lighthouseDeal'
import { chance, dodger, guesser, looker, runner, type Player } from './lighthousePlayers'
import { wayFrom } from './lighthouseThinking'

const { levels } = stops.crab.imagined.puzzle as LighthouseRules
const ALL = levels.flatMap((decks, star) => decks.map((rules, i) => ({ star: star + 1, number: i + 1, rules })))
const DEALS = 5
const TRIES = 3

/** The same "random" numbers every time, so the tests never change their mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

const dealt = new Map<DeckRules, Deck[]>()
beforeAll(() => {
  const random = dice(29)
  for (const { rules } of ALL) {
    const decks: Deck[] = []
    while (decks.length < DEALS) {
      const deck = tryDeal(rules, random)
      if (deck) decks.push(deck)
    }
    dealt.set(rules, decks)
  }
}, 90_000)

/** How often this player gets to the door, on one try. */
const rate = (rules: DeckRules, player: Player): number => dealt.get(rules)!.reduce((all, deck) => all + chance(deck, player), 0) / DEALS
/** And with all three tries. */
const winRate = (rules: DeckRules, player: Player): number => 1 - (1 - rate(rules, player)) ** TRIES

describe.each(ALL)('deck $number for star $star', ({ rules }) => {
  it('has a way that works, and it is as long as it should be', () => {
    for (const deck of dealt.get(rules)!) {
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
    expect(winRate(rules, guesser)).toBeLessThan(0.15)
    expect(winRate(rules, runner)).toBeLessThan(0.05)
  }, 20_000)

  it('is dealt fairly', () => {
    for (const deck of dealt.get(rules)!) {
      const first = startOf(deck)
      expect([deck.walls.length, deck.gaps.length, deck.carts.length]).toEqual([rules.walls, rules.gaps, rules.carts ?? 0])
      expect(new Set([...deck.walls, ...deck.gaps, ...deck.carts, deck.start, deck.door]).size).toBe(rules.walls + rules.gaps + (rules.carts ?? 0) + 2)
      expect(isLit(deck, first, deck.start)).toBe(false)
      // Walls on wheels are never only for show.
      if (deck.carts.length) expect(wayFrom({ ...deck, walls: [...deck.walls, ...deck.carts], carts: [] }, { ...first, carts: [] })).toBeUndefined()
    }
  })
})

describe('a whole run', () => {
  const run = (star: number, player: Player): number => levels[star - 1].reduce((all, rules) => all * winRate(rules, player), 1)

  it('for one star is always won by somebody who looks one step ahead', () => {
    for (const rules of levels[0]) expect(rate(rules, looker)).toBeGreaterThan(0.99)
  })

  it('for one star is not won by only staying out of the light', () => expect(run(1, dodger)).toBeLessThan(0.2))

  it('for two or three stars takes a plan', () => {
    for (const star of [2, 3]) for (const player of [dodger, looker]) expect(run(star, player)).toBeLessThan(0.01)
  }, 20_000)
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
