import { describe, expect, it } from 'vitest'
import { places, type RocketGoal } from '../content/places'
import { missions, type Mission } from '../content/trays'
import {
  EMPTY,
  everyRocket,
  followsHints,
  followsTheMeter,
  knowsTheBasics,
  play,
  sameEveryTime,
  tapsAnything,
  tapsEverything,
} from './pretendPlayers'
import { fly, isFuel, rangeOf, type Design } from './rules'
import { MOST_STARS, neatness, praise } from './stars'
import { leftOf, partsIn } from './tray'

/**
 * How often watching the distance meter is enough to get there. For Saturn it hardly ever is: more tanks make the meter go up,
 * but then the rocket is too heavy for the second ion engine. He has to think of that, or ask for help. The ruins need every
 * lesson at once.
 */
const METER_ARRIVES: Partial<Record<RocketGoal, number>> = { saturn: 0.05, neptune: 0.1, ruins: 0.05 }

describe.each(Object.entries(missions) as [RocketGoal, Mission][])('the puzzle for %s', (id, mission) => {
  const { tray, answer } = mission
  const goal = places[id]
  const working = [...everyRocket(tray)].filter((d) => fly(d, goal).kind === 'ok')

  it('has an answer that fits its tray, with pieces to spare', () => {
    expect(fly(answer, goal).kind).toBe('ok')
    const left = partsIn(tray).map((part) => leftOf(tray, answer, part))
    expect(Math.min(...left)).toBe(0)
    expect(Math.max(...left)).toBeGreaterThan(0)
  })
  it('has one oxygen tank for every fuel tank', () => {
    const { fuel = 0, marsFuel = 0, iceFuel = 0, oxygen } = tray
    expect(oxygen).toBe(fuel + marsFuel + iceFuel)
  })
  it('has just one neatest rocket, which is the answer', () => {
    const neatest = working.filter((d) => neatness(d, answer) === MOST_STARS)
    expect(neatest).toHaveLength(1)
    expect(neatest[0].stack.slice().sort()).toEqual(answer.stack.slice().sort())
  })
  it('has several heavier rockets that get there too, for two stars', () => {
    expect(working.filter((d) => neatness(d, answer) === 2).length).toBeGreaterThan(1)
  })
  it('names pieces that the rocket could really do without', () => {
    const tanks = (d: Design) => d.stack.filter((part) => isFuel(part) || part === 'oxygen').length
    for (const d of working) {
      const said = praise(d, answer, neatness(d, answer))
      if (said === 'boosters') expect(d.left && !answer.left).toBe(true)
      else if (said === 'tanks') expect(tanks(d)).toBeGreaterThan(tanks(answer))
      else if (said === 'pieces') expect(d.stack.length).toBeGreaterThan(answer.stack.length)
      else expect(said).toBe('all')
    }
  })
  it('is rarely solved by tapping at random, and hardly ever neatly', () => {
    for (const player of [tapsAnything, tapsEverything]) expect(play(player, mission, goal).arrived).toBeLessThan(0.05)
    expect(play(knowsTheBasics, mission, goal).arrived).toBeLessThan(0.1)
    for (const player of [tapsAnything, tapsEverything, knowsTheBasics]) expect(play(player, mission, goal).neat).toBeLessThan(0.03)
  })
  it('never gives three stars for only watching the distance meter', () => {
    const { arrived, neat } = play(followsTheMeter, mission, goal, 1000)
    expect(arrived).toBeGreaterThan(METER_ARRIVES[id] ?? 0.3)
    expect(neat).toBe(0)
  })
  it('can always be finished by following the hints', () => {
    const random = sameEveryTime()
    const starts = [EMPTY, ...Array.from({ length: 300 }, () => tapsAnything(tray, random, goal))]
    const steps = starts.map((start) => followsHints(start, answer, goal))
    expect(Math.max(...steps)).toBeLessThanOrEqual(24)
  })
})

it('does not need the ion engine for Vesta, where it is earned, but does for the neatest rocket to Ceres', () => {
  expect(missions.vesta.tray.ionEngine).toBeUndefined()
  const { answer } = missions.ceres
  const without: Design = { ...answer, stack: answer.stack.filter((part) => part !== 'ionEngine') }
  expect(rangeOf(without)).toBeLessThan(places.ceres.need)
})

it('needs the solar wings and a better rocket for Jupiter than for Ceres', () => {
  const { answer } = missions.jupiter
  expect(fly({ ...answer, wings: false }, places.jupiter).kind).toBe('tooDim')
  expect(fly({ ...missions.ceres.answer, wings: true }, places.jupiter).kind).toBe('short')
})

it('needs a second ion engine for three stars at Saturn, and a splitter between the two', () => {
  const { answer } = missions.saturn
  const without = (index: number): Design => ({ ...answer, stack: answer.stack.filter((_, i) => i !== index) })
  expect(fly(without(5), places.saturn).kind).toBe('ionStuck')
  const fromJupiter = [...everyRocket(missions.jupiter.tray)].map((d) => fly(d, places.saturn).kind)
  expect(fromJupiter).not.toContain('ok')
})

it('needs both fusion engines and the light sail on top for the ruins, and boosters without the best fuel', () => {
  const { answer, tray } = missions.ruins
  const working = [...everyRocket(tray)].filter((d) => fly(d, places.ruins).kind === 'ok')
  expect(working.filter((d) => (!d.stack.includes('iceFuel') && !d.left) || d.stack.at(-2) !== 'lightSail')).toEqual([])
  const oneFusion = { ...answer, stack: answer.stack.filter((_, i) => i !== 4 && i !== 5) }
  expect(fly(oneFusion, places.ruins).kind).toBe('short')
  expect([...everyRocket(missions.pluto.tray)].filter((d) => fly(d, places.ruins).kind === 'ok')).toEqual([])
})

it('needs the Sun shield for Mercury, and it can never be forgotten', () => {
  const { tray } = missions.mercury
  const bare = [...everyRocket(tray)].map((d) => ({ ...d, shield: false }))
  expect(bare.some((d) => fly(d, places.mercury).kind === 'tooHot')).toBe(true)
  expect(bare.some((d) => fly(d, places.mercury).kind === 'ok')).toBe(false)
})

it.each(['moon', 'mars', 'ceres'] as const)('gives two stars for the answer to %s with boosters it did not need, and one for more', (id) => {
  const { tray, answer } = missions[id]
  expect(neatness({ ...answer, left: true, right: true }, answer)).toBe(2)
  const working = [...everyRocket(tray)].filter((d) => fly(d, places[id]).kind === 'ok')
  expect(working.some((d) => neatness(d, answer) === 1)).toBe(true)
})

it('has none left of a piece that a saved rocket uses too many of', () => {
  const saved: Design = { ...EMPTY, stack: ['engine', 'fuel', 'fuel'] }
  expect(leftOf({ fuel: 1 }, saved, 'fuel')).toBe(0)
})
