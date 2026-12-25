import { describe, expect, it } from 'vitest'
import { deal, easier, TRIPS } from './roverDeal'
import { RoverPlan } from './roverPlan'
import { drive, HILL_BARS, type Ground, type Move, type Trip } from './roverRules'
import { hint, solve } from './roverThinking'

const GAMES = 200
const MOVES: Move[] = ['left', 'forward', 'right']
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
/** Takes the shortest way to the ice, and does not care about sand, hills or the battery. */
const rusher: Player = (trip) => {
  const ground = trip.ground.map((row) => row.map((g): Ground => (g === 'rock' ? 'rock' : 'flat')))
  return solve({ ...trip, ground, battery: 99 })!
}

const winRate = (trip: number, player: Player): number =>
  Array.from({ length: GAMES }, () => deal(trip)).filter((t) => wins(t, player(t))).length / GAMES

describe.each(Array.from({ length: TRIPS }, (_, i) => [i + 1, i] as const))('trip %i', (_, trip) => {
  it('can always be won by planning', () => expect(winRate(trip, thinker)).toBe(1))
  it('is nearly always lost with a random plan', () => expect(winRate(trip, filler)).toBeLessThan(0.08))
  it('is nearly always lost by tapping random buttons', () => expect(winRate(trip, tapper)).toBeLessThan(0.05))
  it('can always be won by following the hints, whatever the plan was before', () => {
    for (let i = 0; i < GAMES; i++) {
      const map = deal(trip)
      const plan = filler(map)
      for (let taps = 0; taps < 60; taps++) {
        const next = hint(map, plan)
        if (next === 'go') break
        if ('add' in next) plan.push(next.add)
        else plan.splice(next.remove, 1)
        expect(plan.length).toBeLessThanOrEqual(map.slots)
      }
      expect(wins(map, plan)).toBe(true)
    }
  })
})

describe('rover rules', () => {
  it('punishes rushing through sand and over hills', () => {
    expect([1, 2].map((trip) => winRate(trip, rusher))).toEqual([0, 0])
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
    const trip = deal(0)
    expect(easier(trip)).toMatchObject({ slots: trip.slots + 1, battery: trip.battery + 1, ground: trip.ground })
  })
})
