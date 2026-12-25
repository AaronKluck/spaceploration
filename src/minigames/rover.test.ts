import { describe, expect, it } from 'vitest'
import { mars } from '../content/mars'
import type { RoverMap, RoverRules } from '../content/place'
import { deal, easier } from './roverDeal'
import { RoverPlan } from './roverPlan'
import { drive, HILL_BARS, isHigh, type Ground, type Move, type Trip } from './roverRules'
import { hint, nearestFirst, solve } from './roverThinking'

const GAMES = 40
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
const rusher: Player = (trip) => {
  const ground = trip.ground.map((row) => row.map((g): Ground => (g === 'rock' ? 'rock' : 'flat')))
  return solve({ ...trip, ground, battery: 99 })!
}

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

describe('more stars', () => {
  it('are harder to win without looking ahead', () => {
    const [one, two, three] = [1, 2, 3].map((stars) => winLevel(stars, oneByOne))
    expect(two).toBeLessThan(one)
    expect(three).toBeLessThan(one / 2)
  })
  it('need more than going for the nearest ice', () => {
    const maps = ['sunLater', 'twoSuns', 'ledge', 'ledgeWay', 'ledgeSun'] as const
    expect(maps.map((map) => winRate(map, nearestFirst))).toEqual([0, 0, 0, 0, 0])
  })
  it('really need the sunny spots and the ledge', () => {
    const noSun = (trip: Trip): Trip => ({ ...trip, ground: trip.ground.map((row) => row.map((g) => (g === 'sun' ? 'flat' : g))) })
    for (const map of ['sun', 'sunLater', 'twoSuns', 'ledgeSun'] as const) expect(maps[map].filter((t) => solve(noSun(t)))).toEqual([])
    for (const map of ['ledge', 'ledgeWay', 'ledgeSun'] as const) {
      expect(maps[map].every((t) => isHigh(t, t.start) && t.ice.some((i) => isHigh(t, i)) && t.ice.some((i) => !isHigh(t, i)))).toBe(true)
    }
  })
})

describe('rover rules', () => {
  it('punishes rushing through sand and over hills', () => {
    expect((['sand', 'hills'] as const).map((map) => winRate(map, rusher))).toEqual([0, 0])
  })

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
    expect([...maps.ledge, ...maps.ledgeWay, ...maps.ledgeSun].filter(hidden)).toEqual([])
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
