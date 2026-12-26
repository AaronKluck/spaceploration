import { describe, expect, it } from 'vitest'
import { mars } from '../content/mars'
import type { RoverMap, RoverRules } from '../content/place'
import { LEVELS_FOR } from './puzzleStars'
import { deal, Dealer, easier } from './roverDeal'
import { needsHill, without } from './roverLessons'
import { RoverPlan } from './roverPlan'
import { drive, HILL_BARS, isHigh, type Ground, type Move, type Spot, type Trip } from './roverRules'
import { hint, nearestFirst, PLENTY, solve } from './roverThinking'

const GAMES = 30
/** How often everyone plays each map, because some of them guess. */
const TRIES = 5
const MOVES: Move[] = ['left', 'forward', 'right']
const { levels: LEVELS } = mars.puzzle as RoverRules
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]
const wins = (trip: Trip, plan: readonly Move[]): boolean => drive(trip, plan).ending === 'won'

/** Makes a plan by looking at the map. */
type Player = (trip: Trip) => Move[]

/** Plans the whole way before pressing Go. */
const thinker: Player = (trip) => solve(trip)!
/** Fills every space with any move, and then presses Go. */
const filler: Player = ({ slots }) => Array.from({ length: slots }, () => pick(MOVES))
/** Taps any button on the screen: a move, a move to take out, or Go. */
const tapper: Player = ({ slots }) => {
  const plan: Move[] = []
  for (;;) {
    const button = Math.floor(Math.random() * (MOVES.length + 1 + plan.length))
    if (button < MOVES.length && plan.length < slots) plan.push(MOVES[button])
    else if (button === MOVES.length && plan.length) return plan
    else if (button > MOVES.length) plan.splice(button - MOVES.length - 1, 1)
  }
}
/** Picks any ice and finds a safe way there, then the next. He never asks what comes after that. */
const oneByOne: Player = (trip) => {
  const plan: Move[] = []
  for (;;) {
    const got = drive(trip, plan).steps.map((s) => s.ice)
    const ways = trip.ice.filter((_, i) => !got.includes(i)).flatMap((ice) => [solve({ ...trip, ice: [ice] }, plan) ?? []])
    const way = pick(ways.filter((w) => w.length))
    if (!way) return plan
    plan.push(...way)
  }
}
/** Takes the shortest way to the ice, and does not care about sand, hills or the battery. */
const rusher: Player = (trip) => solve({ ...without(without(trip, 'sand'), 'hill'), battery: PLENTY })!
/** Always goes around the hills, however long that takes. */
const arounder: Player = (trip) => solve({ ...without(trip, 'hill', 'rock'), slots: PLENTY })?.slice(0, trip.slots) ?? []
/** Never stops at a sunny spot. */
const skipper: Player = (trip) => solve(without(trip, 'sun', 'rock')) ?? []
/** Stops at every sunny spot, whether he needs it or not. */
const sunbather: Player = (trip) => solve({ ...trip, ice: [...trip.ice, ...sunsOf(trip)] }) ?? []

const sunsOf = ({ ground }: Trip): Spot[] => ground.flatMap((line, row) => line.flatMap((kind, col) => (kind === 'sun' ? [{ col, row }] : [])))

/** The same maps for every player. */
const maps = Object.fromEntries(LEVELS.flat().map((map) => [map, Array.from({ length: GAMES }, () => deal(map))])) as Record<RoverMap, Trip[]>
const winRate = (map: RoverMap, player: Player): number => Array.from({ length: TRIES }, () => maps[map].filter((t) => wins(t, player(t))).length).reduce((a, b) => a + b) / GAMES / TRIES
/** How often he wins all the maps for this many stars in one go each. */
const winLevel = (stars: number, player: Player): number => LEVELS[stars - 1].reduce((all, map) => all * winRate(map, player), 1)

describe.each(LEVELS.flat())('map with %s', (map) => {
  it('can always be won by planning', () => expect(winRate(map, thinker)).toBe(1))
  it('is nearly always lost with a random plan', () => expect(winRate(map, filler)).toBeLessThan(0.08))
  it('is nearly always lost by tapping random buttons', () => expect(winRate(map, tapper)).toBeLessThan(0.05))
  it('can always be won by following the hints, whatever the plan was before', () => {
    for (const trip of maps[map]) {
      const plan = filler(trip)
      for (let taps = 0; taps < 60; taps++) {
        const next = hint(trip, plan)
        if (next === 'go') break
        if ('add' in next) plan.push(next.add)
        else plan.splice(next.remove, 1)
        expect(plan.length).toBeLessThanOrEqual(trip.slots)
      }
      expect(wins(trip, plan)).toBe(true)
    }
  })
  it('fits on a phone, even with more room after misses', () => {
    for (const trip of maps[map]) expect(easier(easier(trip)).slots).toBeLessThanOrEqual(14)
  })
})

describe('a run', () => {
  it('has five maps for two stars and seven for three', () => {
    expect(LEVELS.map((level) => level.length)).toEqual([3, LEVELS_FOR[2], LEVELS_FOR[3]])
  })
  it('gets its maps in the right order, even when they are made ahead of time', () => {
    const dealer = new Dealer(['rocks', 'sand', 'ledge'])
    dealer.workAhead(5)
    expect([dealer.next().size, dealer.next().ledge, !!dealer.next().ledge]).toEqual([4, undefined, true])
  })
})

describe('hills', () => {
  const twoWays = ['hills', 'sunHills', 'ledgeHills', 'ledgeAll'] as const
  it('are sometimes best to go over, and sometimes best to go around', () => {
    for (const map of twoWays) {
      const over = maps[map].filter(needsHill).length / GAMES
      expect(over).toBeGreaterThan(0.15)
      expect(over).toBeLessThan(0.85)
    }
  })
  it('cannot be won by always going around, or by always taking the shortest way', () => {
    for (const map of twoWays) for (const player of [arounder, rusher]) expect(winRate(map, player)).toBeLessThan(0.85)
  })
  it('always leave a way around, even when it is too long', () => {
    const all = [...twoWays, 'sunClimb'] as const
    for (const trip of all.flatMap((map) => maps[map])) expect(solve({ ...without(trip, 'hill', 'rock'), slots: PLENTY, battery: PLENTY })).toBeDefined()
  })
})

describe('sunny spots', () => {
  const needed = ['sun', 'sunLater', 'twoSuns', 'sunClimb', 'ledgeSun', 'ledgeSuns', 'ledgeTop', 'ledgeAll'] as const
  it('are out of the way', () => {
    for (const map of [...needed, 'sunHills'] as const) {
      for (const trip of maps[map]) {
        // On a map with a choice, the hills may not be on the best way.
        const direct = solve({ ...(needsHill(trip) ? trip : without(trip, 'hill', 'rock')), battery: PLENTY })!
        expect(drive({ ...trip, battery: PLENTY }, direct).steps.some((s) => s.filled)).toBe(false)
      }
    }
  })
  it('are nearly always worth the trip', () => {
    for (const map of needed) expect(winRate(map, skipper)).toBe(0)
  })
  it('are worth it only some of the time on one map', () => {
    for (const player of [skipper, sunbather]) {
      expect(winRate('sunHills', player)).toBeGreaterThan(0.15)
      expect(winRate('sunHills', player)).toBeLessThan(0.85)
    }
  })
})

describe('more stars', () => {
  it('are harder to win without looking ahead', () => {
    const [one, two, three] = [1, 2, 3].map((stars) => winLevel(stars, oneByOne))
    expect(two).toBeLessThan(one)
    expect(three).toBeLessThan(one / 2)
  })
  it('need more than going for the nearest ice', () => {
    for (const map of LEVELS.slice(1).flat()) expect(winRate(map, nearestFirst)).toBe(0)
  })
  it('have ice above and below every ledge', () => {
    for (const map of LEVELS[2]) {
      expect(maps[map].every((t) => isHigh(t, t.start) && t.ice.some((i) => isHigh(t, i)) && t.ice.some((i) => !isHigh(t, i)))).toBe(true)
    }
  })
})

describe('rover rules', () => {
  it('punishes rushing through sand', () => expect(winRate('sand', rusher)).toBe(0))

  const flat = (over: Partial<Trip> = {}): Trip => ({
    size: 3,
    ground: Array.from({ length: 3 }, () => Array<Ground>(3).fill('flat')),
    ice: [{ col: 2, row: 0 }],
    start: { col: 1, row: 2, facing: 0 },
    slots: 9,
    battery: 9,
    ...over,
  })
  const withGround = (kind: Ground): Trip => {
    const trip = flat()
    trip.ground[1][1] = kind
    return trip
  }

  it('drives, turns and picks up ice', () => {
    const { steps, ending } = drive(flat(), ['forward', 'forward', 'right', 'forward'])
    expect(ending).toBe('won')
    expect(steps.at(-1)).toMatchObject({ to: { col: 2, row: 0, facing: 1 }, battery: 6, ice: 0 })
  })

  it('stops at the first thing that goes wrong', () => {
    const over: Move[] = ['forward', 'left', 'forward', 'forward', 'left']
    expect(drive(withGround('rock'), over)).toMatchObject({ ending: 'crash', steps: { length: 1 } })
    expect(drive(withGround('sand'), over)).toMatchObject({ ending: 'stuck', steps: { length: 1 } })
    expect(drive(flat(), over)).toMatchObject({ ending: 'fell', steps: { length: 4 } })
    expect(drive(flat(), ['forward'])).toMatchObject({ ending: 'early' })
  })

  it('uses more battery on hills, and nothing for turns', () => {
    expect(drive(withGround('hill'), ['left', 'right', 'forward']).steps.map((s) => s.battery)).toEqual([9, 9, 9 - HILL_BARS])
    expect(drive({ ...withGround('hill'), battery: HILL_BARS - 1 }, ['forward']).ending).toBe('empty')
    expect(drive(flat({ battery: 1 }), ['forward', 'forward']).ending).toBe('empty')
  })

  it('fills up the battery at a sunny spot, even with nothing left', () => {
    const trip = { ...withGround('sun'), battery: 1 }
    expect(drive(trip, ['forward', 'forward']).steps.map((s) => s.battery)).toEqual([1, 0])
  })

  it('lets the rover hop down the ledge, but never climb up', () => {
    const ledge = [0, 1, 2].map((row) => Array<boolean>(3).fill(row === 1))
    const { steps, ending } = drive(flat({ ledge, start: { col: 1, row: 1, facing: 0 } }), ['forward', 'left', 'left', 'forward'])
    expect(ending).toBe('steep')
    expect(steps[0].mishap).toBeUndefined()
  })

  it('never hides anything behind a wall that faces away from us', () => {
    const hidden = (trip: Trip) => trip.ledge!.some((line, row) => line.some((high, col) => high && row > 0 && !trip.ledge![row - 1][col]))
    expect(LEVELS[2].flatMap((map) => maps[map]).filter(hidden)).toEqual([])
  })

  it('lets him swap a move, or squeeze one in', () => {
    const plan = new RoverPlan()
    for (const move of ['forward', 'right', 'forward'] as const) plan.add(move)
    plan.bad = 1
    plan.take(1)
    expect(plan.bad).toBeUndefined()
    plan.add('left')
    plan.add('forward')
    expect(plan.moves).toEqual(['forward', 'left', 'forward', 'forward'])
    plan.toEnd()
    plan.add('right')
    expect(plan.moves.at(-1)).toBe('right')
  })

  it('gives more room after a miss', () => {
    const trip = deal('rocks')
    expect(easier(trip)).toMatchObject({ slots: trip.slots + 1, battery: trip.battery + 1, ground: trip.ground })
  })
})
