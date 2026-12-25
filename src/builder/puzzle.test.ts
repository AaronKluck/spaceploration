import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { everyMission } from '../content/trays'
import {
  EMPTY,
  followsHints,
  followsTheMeter,
  knowsTheBasics,
  sameEveryTime,
  successRate,
  tapsAnything,
  tapsEverything,
} from './pretendPlayers'
import { fly, rangeOf, type Design } from './rules'
import { leftOf, partsIn } from './tray'

/** Vesta and Ceres are not in the game yet. Once they are, this can use the places alone. */
const NEEDS: Record<string, number> = { vesta: 4.65, ceres: 4.9, moon: places.moon.need, mars: places.mars.need }

describe.each(Object.entries(everyMission))('the puzzle for %s', (id, { tray, answer }) => {
  const need = NEEDS[id]
  it('has an answer that fits its tray, with pieces to spare', () => {
    expect(fly(answer, need).kind).toBe('ok')
    const left = partsIn(tray).map((part) => leftOf(tray, answer, part))
    expect(Math.min(...left)).toBe(0)
    expect(Math.max(...left)).toBeGreaterThan(0)
  })
  it('is rarely solved by tapping at random, and never by using everything', () => {
    expect(successRate(tapsAnything, tray, need)).toBeLessThan(0.05)
    expect(successRate(knowsTheBasics, tray, need)).toBeLessThan(0.1)
    expect(successRate(tapsEverything, tray, need)).toBe(0)
  })
  it('can always be finished by following the hints', () => {
    const random = sameEveryTime()
    const starts = [EMPTY, ...Array.from({ length: 300 }, () => tapsAnything(tray, random))]
    const steps = starts.map((start) => followsHints(start, answer, need))
    expect(Math.max(...steps)).toBeLessThanOrEqual(24)
  })
})

it('needs an idea for Mars and Vesta: watching the distance meter is not enough', () => {
  for (const id of ['mars', 'vesta']) expect(successRate(followsTheMeter, everyMission[id].tray, NEEDS[id], 1000)).toBe(0)
})

it('does not need the ion engine for Vesta, where it is earned, but does for Ceres', () => {
  expect(everyMission.vesta.tray.ionEngine).toBeUndefined()
  const { answer } = everyMission.ceres
  const without: Design = { ...answer, stack: answer.stack.filter((part) => part !== 'ionEngine') }
  expect(rangeOf(without)).toBeLessThan(NEEDS.ceres)
})
