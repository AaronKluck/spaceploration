import { describe, expect, it } from 'vitest'
import { COLS, COOL, choices, fly, setOff, TOO_HOT, type Course, type Ride, type Spot } from './balloonCourse'
import { deal, LEVELS, MOST_HELP } from './balloonDeal'
import { grabber, guesser, plan, winChance, type Player } from './balloonThinking'

const WINDS = [1, 2, 3, 4]
const COURSES = 150
const STARTS = [0, 1, 2, 3]

const average = (numbers: number[]): number => numbers.reduce((sum, n) => sum + n, 0) / numbers.length
const thinker: Player = (course, ride) => [plan(course, ride)![0]]
const chance = (course: Course, player: Player, extra = 0): number => winChance(course, setOff({ ...course, gas: course.gas + extra }), player)

describe.each([['first', 0], ['second', 1]] as const)('the %s part of a ride', (_, part) => {
  // The first part always starts from the ground. The second starts at the height where the first one ended.
  const starts = part ? STARTS : [0]
  const courses = Array.from({ length: COURSES }, (_, i) => deal(WINDS, LEVELS[part], starts[i % starts.length]))

  it('can always be won by planning ahead', () => expect(courses.every((c) => chance(c, thinker) === 1)).toBe(true))
  it('is nearly always lost by tapping at random', () => expect(average(courses.map((c) => chance(c, guesser)))).toBeLessThan(part ? 0.01 : 0.05))
  it('is still lost that way with the extra gas from trying again', () =>
    expect(average(courses.map((c) => chance(c, guesser, MOST_HELP)))).toBeLessThan(part ? 0.01 : 0.05))
  it('is often lost by looking only one stretch ahead', () => expect(average(courses.map((c) => chance(c, grabber)))).toBeLessThan(part ? 0.25 : 0.6))

  it('is laid out fairly', () => {
    for (const { samples, storms, ship, start } of courses) {
      const all = [...samples, ...storms, ...(ship ? [ship] : [])]
      expect(new Set(all.map((s) => `${s.col} ${s.row}`)).size).toBe(all.length)
      expect(all.every((s) => s.col > 0 && s.col < COLS)).toBe(true)
      expect(storms.every((s) => s.row >= COOL)).toBe(true)
      expect(start).toBeLessThan(WINDS.length)
    }
  })
})

it('is won at random in fewer than 1 of 100 whole rides', () => {
  const both = LEVELS.map((level) => average(Array.from({ length: COURSES }, () => chance(deal(WINDS, level), guesser))))
  expect(both[0] * both[1]).toBeLessThan(0.01)
})

describe('balloon rules', () => {
  const spot = (col: number, row: number): Spot => ({ col, row })
  const open = (change: Partial<Course> = {}): Course => ({ winds: WINDS, samples: [], storms: [], start: 0, gas: 5, ...change })
  const at = (course: Course, change: Partial<Ride>): Ride => ({ ...setOff(course), ...change })

  it('blows farther the higher he is, and never back', () => {
    const course = open()
    expect(WINDS.map((_, to) => fly(course, setOff(course), to).after.col)).toEqual([1, 2, 3, 4])
  })

  it('uses one gas for each step up or down, and none for staying', () => {
    const course = open()
    expect(fly(course, at(course, { row: 1 }), 3).after.gas).toBe(3)
    expect(fly(course, at(course, { row: 1 }), 0).after.gas).toBe(4)
    expect(fly(course, at(course, { row: 1 }), 1).after.gas).toBe(5)
    expect(choices(course, at(course, { row: 2, gas: 1 }))).toEqual([1, 2, 3])
    expect(choices(course, at(course, { row: 2, gas: 0 }))).toEqual([2])
  })

  it('catches everything on the way, also while rising', () => {
    const course = open({ samples: [spot(0, 1), spot(2, 2), spot(5, 0)] })
    expect(fly(course, setOff(course), 2).after.jars).toEqual([true, true, false])
  })

  it('ends at the first dark cloud he touches', () => {
    const course = open({ storms: [spot(0, 2)] })
    expect(fly(course, setOff(course), 3)).toMatchObject({ ending: 'storm', path: [spot(0, 1), spot(0, 2)] })
  })

  it('ends when he has blown past some air, or past the ship', () => {
    const air = open({ samples: [spot(1, 0)] })
    expect(fly(air, setOff(air), 1).ending).toBe('missed')
    const ship = open({ ship: spot(COLS - 1, 1) })
    expect(fly(ship, at(ship, { col: COLS - 2, row: 2 }), 2).ending).toBe('missed')
    expect(fly(ship, at(ship, { col: COLS - 2, row: 2 }), 1).ending).toBe('home')
  })

  it('heats up near the ground, and cools off only up high', () => {
    const course = open()
    const warm = at(course, { heat: TOO_HOT - 1 })
    expect(fly(course, warm, 0).ending).toBe('hot')
    expect(fly(course, warm, 1).after.heat).toBe(TOO_HOT - 1)
    expect(fly(course, warm, COOL).after.heat).toBe(0)
  })

  it('knows when it is too late', () => {
    const course = open({ samples: [spot(3, 3)], gas: 1 })
    expect(plan(course, setOff(course))).toBeUndefined()
  })
})
