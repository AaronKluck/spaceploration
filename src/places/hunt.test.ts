import { MathUtils, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { latLon, worlds } from '../world/worlds'
import { FILM, Hunt, type HuntFact } from './hunt'
import { firstTurn } from './turn'

/** Where a pretend player points the camera next. */
type Player = (target: HuntFact, all: HuntFact[], random: () => number) => Vector3

const hunts = Object.values(places)
  .map((p) => ({ id: p.id, face: p.face, facts: p.facts.filter((f): f is HuntFact => !!f.clue) }))
  .filter((h) => h.facts.length)

/** The same "random" numbers every time, so the test never changes its mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

const middleOf = ({ clue }: HuntFact): Vector3 => {
  const { lat, lon } = clue.where[Math.floor(clue.where.length / 2)]
  return latLon(lat, lon)
}
const anywhere = (random: () => number): Vector3 => latLon(MathUtils.radToDeg(Math.asin(random() * 2 - 1)), random() * 360)
const nudge = (at: Vector3, degrees: number, random: () => number): Vector3 =>
  at.clone().applyAxisAngle(anywhere(random), MathUtils.degToRad(degrees * random()))

/** Turns the globe however and snaps. */
const tapsAtRandom: Player = (_, __, random) => anywhere(random)
/** Finds the right thing every time, with a slightly shaky hand. */
const followsClues: Player = (target, _, random) => nudge(middleOf(target), 8, random)
/** Photographs interesting things, without listening to the clue. */
const ignoresClues: Player = (_, all, random) => middleOf(all[Math.floor(random() * all.length)])
/** Is right 6 times out of 10. Otherwise takes a picture of something else. */
const getsMixedUp: Player = (target, all, random) =>
  random() < 0.6 ? nudge(middleOf(target), 8, random) : random() < 0.5 ? anywhere(random) : middleOf(all[Math.floor(random() * all.length)])

function wins(facts: HuntFact[], player: Player, random: () => number, losses = 0): boolean {
  const hunt = new Hunt(facts)
  for (let i = 0; i < losses; i++) hunt.again()
  while (!hunt.won && !hunt.lost) hunt.snap(player(hunt.target!, facts, random))
  return hunt.won
}

function winRate(facts: HuntFact[], player: Player, losses = 0): number {
  const random = dice(7)
  const games = 4000
  return Array.from({ length: games }, () => wins(facts, player, random, losses)).filter(Boolean).length / games
}

describe.each(hunts)('the photo mission on $id', ({ id, face, facts }) => {
  it('is always won by following the clues', () => expect(winRate(facts, followsClues)).toBe(1))
  it('is hardly ever won by snapping at random, even after losing three times', () => {
    expect(winRate(facts, tapsAtRandom)).toBeLessThan(0.02)
    expect(winRate(facts, tapsAtRandom, 3)).toBeLessThan(0.05)
  })
  it('is usually lost without listening to the clues', () => expect(winRate(facts, ignoresClues)).toBeLessThan(0.2))
  it('is usually won by someone who gets mixed up, and more often after losing', () => {
    expect(winRate(facts, getsMixedUp)).toBeGreaterThan(0.6)
    expect(winRate(facts, getsMixedUp, 2)).toBeGreaterThan(winRate(facts, getsMixedUp))
  })
  it('does not open with the first answer already in the frame', () => {
    expect(new Hunt(facts).snap(firstTurn(worlds[id], face).middle)).not.toMatch(/found|hot/)
  })
  it('puts the marker for each fact on or beside the thing itself', () => {
    for (const fact of facts) {
      const near = fact.clue.where.some(({ lat, lon, size }) => latLon(lat, lon).angleTo(latLon(fact.lat, fact.lon)) < MathUtils.degToRad(size))
      expect(near, `${id}: ${fact.id}`).toBe(true)
    }
  })
})

describe('the rules', () => {
  const [{ facts }] = hunts
  const good = (hunt: Hunt) => hunt.snap(middleOf(hunt.target!))
  const bad = (hunt: Hunt) => hunt.snap(middleOf(hunt.target!).negate())

  it('good pictures are free, and wrong ones use film', () => {
    const hunt = new Hunt(facts)
    expect(good(hunt)).toBe('found')
    expect(hunt.film).toBe(FILM)
    expect(bad(hunt)).toBe('cold')
    expect(hunt.film).toBe(FILM - 1)
  })
  it('says hot, warm or cold', () => {
    const small = facts.find((f) => f.clue.where.length === 1)!
    const [{ lat, lon, size }] = small.clue.where
    const past = (degrees: number) => new Hunt([small]).snap(latLon(lat - size - degrees, lon))
    expect([past(10), past(40), past(80)]).toEqual(['hot', 'warm', 'cold'])
  })
  it('a lost round starts over with more film', () => {
    const hunt = new Hunt(facts)
    good(hunt)
    while (!hunt.lost) bad(hunt)
    hunt.again()
    expect([hunt.found.length, hunt.film]).toEqual([0, FILM + 1])
  })
})
