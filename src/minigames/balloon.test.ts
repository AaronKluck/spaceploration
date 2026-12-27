import { describe, expect, it } from 'vitest'
import { BALLOON_LINES } from '../content/lines'
import { venus } from '../content/venus'
import { act, COLS, COOL, choices, fall, fly, landsAt, losesAtOnce, moves, setOff, TOO_HOT, wayToTrouble, type Course, type Ride, type Spot } from './balloonCourse'
import { deal, MOST_HELP } from './balloonDeal'
import { news } from './balloonNews'
import { chaser, grabber, guesser, plan, winChance, type Player } from './balloonThinking'
import { LEVELS_FOR } from './puzzleStars'

if (venus.puzzle?.kind !== 'balloon') throw new Error('No balloon on Venus')
const { winds: WINDS, levels } = venus.puzzle
const COURSES = 150

const average = (numbers: number[]): number => numbers.reduce((sum, n) => sum + n, 0) / numbers.length
const thinker: Player = (course, ride) => [plan(course, ride)!.picks[0]]
const chance = (course: Course, player: Player, extra = 0): number => winChance(course, setOff({ ...course, gas: course.gas + extra }), player)

/** The first part always starts from the ground. The next one starts at the height where that one ended. */
const dealt = levels.map((parts) => parts.map((part, p) => Array.from({ length: COURSES }, (_, i) => deal(WINDS, part, p && i % WINDS.length))))
const allParts = dealt.flatMap((parts, level) => parts.map((courses, part) => ({ stars: level + 1, part: part + 1, courses, rules: levels[level][part] })))

it('has as many parts as every puzzle with stars', () => {
  expect(levels.map((parts) => parts.length)).toEqual([2, LEVELS_FOR[2], LEVELS_FOR[3]])
  for (const parts of levels) expect(parts.map((p) => !!p.ship)).toEqual(parts.map((_, i) => i === parts.length - 1))
})

describe.each(allParts)('for $stars stars, part $part', ({ part, courses, rules }) => {
  it('can always be won by planning ahead', () => expect(courses.every((c) => chance(c, thinker) === 1)).toBe(true))
  it('is nearly always lost by tapping at random, also with the extra gas from trying again', () => {
    // With one star, part 2 is won 0.84% of the time on average. A limit too close to that fails by chance.
    const most = rules.wide ? 0.07 : part > 1 ? 0.014 : 0.05
    for (const extra of [0, MOST_HELP]) expect(average(courses.map((c) => chance(c, guesser, extra)))).toBeLessThan(most)
  })

  it('is laid out fairly', () => {
    for (const { samples, storms, drafts, ship, target, from, start } of courses) {
      const all = [...samples, ...storms, ...drafts, ...(ship ? [ship] : [])]
      expect(new Set(all.map((s) => `${s.col} ${s.row}`)).size).toBe(all.length)
      expect(all.every((s) => s.col > from && s.col < COLS)).toBe(true)
      expect(storms.every((s) => s.row >= COOL)).toBe(true)
      expect(drafts.every(({ row, way }) => row + way >= 0 && row + way < WINDS.length)).toBe(true)
      expect(target !== undefined).toBe(!!rules.robot)
      expect(from).toBe(COLS - (rules.wide ?? COLS))
      expect(start).toBeLessThan(WINDS.length)
    }
  })

  it('is always won by going for the next air, if it is for beginners, and hardly ever if not', () => {
    if (rules.gentle) expect(courses.every((c) => chance(c, chaser) === 1)).toBe(true)
    else expect(average(courses.map((c) => chance(c, chaser)))).toBeLessThan(0.7)
  })
  it.runIf(rules.gentle)('cannot be won by staying at one height', () => {
    for (const row of WINDS.keys()) expect(courses.every((c) => chance(c, () => [row]) === 0)).toBe(true)
  })

  it.runIf(rules.drafts)('cannot be won without the rising and sinking air', () => {
    const calm = courses.map((c) => ({ ...c, drafts: [] }))
    expect(calm.every((c) => !plan(c, setOff(c)))).toBe(true)
  })
})

/** How often a whole ride is won, for each star. */
const rides = (player: Player): number[] => dealt.map((parts) => parts.reduce((all, courses) => all * average(courses.map((c) => chance(c, player))), 1))

it('is won at random in fewer than 1 of 100 whole rides, and hardly ever for more stars', () => {
  const [one, ...more] = rides(guesser)
  expect(one).toBeLessThan(0.01)
  expect(Math.max(...more)).toBeLessThan(0.00001)
})

it('is won by going for the next air only with one star', () => {
  const [one, ...more] = rides(chaser)
  expect(one).toBe(1)
  expect(Math.max(...more)).toBeLessThan(0.05)
})

it('is won much less often with every star by looking only one stretch ahead', () => {
  const [one, two, three] = rides(grabber)
  expect(two).toBeLessThan(0.05)
  expect(two).toBeLessThan(one * 0.7)
  expect(three).toBeLessThan(two * 0.7)
})

it('needs few enough taps, even for seven parts', () => {
  const taps = dealt.map((parts) => parts.reduce((sum, courses) => sum + average(courses.map((c) => plan(c, setOff(c))!.picks.length)), 0))
  expect(taps[1]).toBeLessThan(28)
  expect(taps[2]).toBeLessThan(36)
})

it('explains everything only once', () => {
  const { robot, dots, planned, drafts, sinking, updrafts, storms, clouds, ship, last } = BALLOON_LINES
  const said = levels.map((parts, i) => parts.map((_, part) => news(levels, i + 1, part)))
  expect(said[0]).toEqual([[], [storms, ship]])
  expect(said[1]).toEqual([[drafts, sinking], [], [clouds], [], [last]])
  expect(said[2]).toEqual([[robot, dots, planned], [], [clouds], [updrafts], [], [], [last]])
})

describe('balloon rules', () => {
  const spot = (col: number, row: number): Spot => ({ col, row })
  const open = (change: Partial<Course> = {}): Course => ({ winds: WINDS, samples: [], storms: [], drafts: [], from: 0, start: 0, gas: 5, ...change })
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

  it('sets off farther along on a short course', () => {
    const course = open({ from: 4 })
    expect(fly(course, setOff(course), 1).after.col).toBe(6)
  })

  it('knows every way to lose with the next pick', () => {
    const course = open({ samples: [spot(1, 0)], storms: [spot(0, 2)], ship: spot(COLS - 1, 1) })
    expect([0, 1, 2].map((to) => losesAtOnce(course, setOff(course), to))).toEqual([false, true, true])
    const last = at(course, { col: COLS - 2, jars: [true] })
    expect([1, 2].map((to) => losesAtOnce(course, last, to))).toEqual([false, true])
  })

  it('shows trouble where he passes what he missed, and never on top of other air', () => {
    const end = (course: Course, ride: Ride, to: number) => wayToTrouble(course, ride, fly(course, ride, to)).at(-1)
    const course = open({ samples: [spot(2, 0), spot(5, 3)], ship: spot(COLS - 1, 1) })
    expect(end(course, at(course, { col: 1 }), 3)).toEqual(spot(2, 3))
    // Right above the air, he passes it with the first step.
    expect(end(course, at(course, { col: 2, row: 1 }), 3)).toEqual(spot(3, 3))
    expect(end(course, at(course, { col: COLS - 3, jars: [true, true] }), 2)).toEqual(spot(COLS - 1, 2))
  })

  it('knows when it is too late', () => {
    const course = open({ samples: [spot(3, 3)], gas: 1 })
    expect(plan(course, setOff(course))).toBeUndefined()
  })

  it('carries him up or down for free where the air rises or sinks, and he stops there', () => {
    const course = open({ drafts: [{ ...spot(2, 1), way: 1 }, { ...spot(1, 3), way: -1 }] })
    expect(fly(course, at(course, { row: 1 }), 1)).toMatchObject({ path: [spot(1, 1), spot(2, 1), spot(2, 2)], after: { row: 2, gas: 5 } })
    expect(fly(course, at(course, { row: 3 }), 3).path).toEqual([spot(1, 3), spot(1, 2)])
    // Going up or down through it by himself does nothing.
    expect(fly(course, at(course, { col: 2 }), 2).path[0]).toEqual(spot(2, 1))
  })

  it('counts the heat where a stretch ends', () => {
    const course = open({ drafts: [{ ...spot(1, 0), way: 1 }, { ...spot(1, 1), way: -1 }] })
    expect(fly(course, at(course, { heat: 1 }), 0).after.heat).toBe(1)
    expect(fly(course, at(course, { heat: 1, row: 1 }), 1).after.heat).toBe(2)
  })

  it('blows the little robot along at every height that it falls through', () => {
    const course = open({ target: 6 })
    expect(fall(course, spot(3, 2))).toEqual([spot(5, 1), spot(6, 0)])
    expect(landsAt(course, spot(4, 0))).toBe(4)
    expect(act(course, at(course, { col: 3, row: 2 }), 'drop')).toMatchObject({ after: { loaded: false }, ending: undefined })
    expect(act(course, at(course, { col: 3, row: 1 }), 'drop').ending).toBe('astray')
  })

  it('has the little robot only once, and needs it dropped before the target is behind him', () => {
    const course = open({ target: 3 })
    const ride = setOff(course)
    expect(moves(course, ride)).toContain('drop')
    expect(moves(course, { ...ride, loaded: false })).not.toContain('drop')
    expect(fly(course, ride, 2).ending).toBeUndefined()
    expect(fly(course, ride, 3).ending).toBe('missed')
    expect(moves(open(), setOff(open()))).not.toContain('drop')
  })
})
