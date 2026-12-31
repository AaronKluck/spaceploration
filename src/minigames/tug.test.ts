import { describe, expect, it } from 'vitest'
import { sameEveryTime } from '../builder/pretendPlayers'
import { neptune } from '../content/neptune'
import type { TugRules } from '../content/place'
import { dealSky } from './tugDeal'
import { beginner, crossesAll, detective, followsOne, forgetsClouds, forgetsNights, guesser, looksAtIce, looksBetween, winRate } from './tugPlayers'
import { helpsWithLines, iceUnder, isAligned, LOOKS, pencilLine, straighten, TugRound } from './tugRound'
import { along, angleTo, far, lineOf, meet, onMap, right, tug, tugsTonight } from './tugSky'
import { LEVELS_FOR } from './puzzleStars'

const [first, second, third] = (neptune.puzzle as TugRules).levels
const RUNS = 300

describe('tugs', () => {
  it('pull a ball of ice straight at the closest world', () => {
    const home = { x: 0, y: 0 }
    const ice = tug(home, { x: 4, y: 0 }, { x: 0, y: 2 })
    expect(ice.by).toBe('planet')
    expect(ice.now.x).toBeCloseTo(0)
    expect(ice.now.y).toBeGreaterThan(0.6)
    expect(tug(home, { x: 1, y: 0 }, { x: 0, y: 2 }).by).toBe('hidden')
  })

  it('only meet in front of the ice, never behind it', () => {
    const right = { from: { x: -2, y: 0 }, angle: 0 }
    expect(meet(right, { from: { x: 0, y: -2 }, angle: Math.PI / 2 })).toMatchObject({ x: expect.closeTo(0), y: expect.closeTo(0) })
    expect(meet(right, { from: { x: 0, y: -2 }, angle: -Math.PI / 2 })).toBeUndefined()
    expect(meet(right, { from: { x: -2, y: 1 }, angle: 0 })).toBeUndefined()
    expect(meet({ ...right, long: 1.5 }, { from: { x: 0, y: -2 }, angle: Math.PI / 2 })).toBeUndefined()
  })
})

describe('star maps', () => {
  const every = [first, second, third].flatMap((maps, star) => maps.map((map, i) => ({ map, name: `${star + 1} stars, map ${i + 1}` })))

  it.each(every)('$name: all the lines of one night meet at the hidden world', ({ map }) => {
    const random = sameEveryTime()
    for (let i = 0; i < 40; i++) {
      const sky = dealSky(map, random)
      const { ice, hidden, planet, path } = sky
      expect(ice).toHaveLength(map.tugs + (map.before ?? 0) + (map.seen ?? 0))
      expect(!!planet).toBe(map.seen !== undefined)
      expect(onMap(hidden)).toBe(true)
      for (const { home, now } of ice) expect(onMap(home) && onMap(now)).toBe(true)
      for (const { night, world, count } of [
        { night: false, world: tugsTonight(sky), count: map.tugs },
        { night: true, world: path?.before, count: map.before ?? 0 },
      ]) {
        const balls = right(ice).filter((b) => !!b.before === night)
        expect(balls).toHaveLength(count)
        if (count > 1) expect(far(meet(lineOf(balls[0]), lineOf(balls[1]))!, world!)).toBeLessThan(0.01)
      }
      if (!path) continue
      // The same step every night, and it is long enough that looking where it is tonight finds nothing.
      const nights = map.ahead ?? 1
      expect(hidden.x - path.now.x).toBeCloseTo((path.now.x - path.before.x) * nights)
      expect(hidden.y - path.now.y).toBeCloseTo((path.now.y - path.before.y) * nights)
      expect(far(hidden, path.now)).toBeGreaterThan(1.9)
    }
  })

  it('come in runs of 3, 5 and 7', () => expect([first, second, third].map((maps) => maps.length)).toEqual([3, LEVELS_FOR[2], LEVELS_FOR[3]]))
})

describe('one run', () => {
  const start = () => new TugRound(first, 0, sameEveryTime())
  /** The far corner from the hidden world. */
  const nowhere = ({ sky }: TugRound) => ({ x: sky.hidden.x > 0 ? -5 : 5, y: sky.hidden.y > 0 ? -3 : 3 })

  it('ends after three wrong looks, and then gives a new map with a bigger ring', () => {
    const round = start()
    const { sky, ring } = round
    for (let i = 0; i < LOOKS; i++) {
      expect(round.lost).toBe(false)
      expect(round.look(nowhere(round))).toBe('nothing')
    }
    expect(round.lost).toBe(true)
    round.again()
    expect(round).toMatchObject({ looks: LOOKS, done: 0, misses: 1 })
    expect(round.sky).not.toBe(sky)
    expect(round.ring).toBeGreaterThan(ring)
  })

  it('gives fewer looks on some maps, again after a loss', () => {
    const round = new TugRound([{ tugs: 2, looks: 2 }], 0, sameEveryTime())
    round.look(nowhere(round))
    expect(round.lost).toBe(false)
    round.look(nowhere(round))
    expect(round.lost).toBe(true)
    round.again()
    expect(round.looks).toBe(2)
  })

  it('says when a look was nearly right', () => {
    const round = start()
    const { hidden } = round.sky
    expect(round.look({ x: hidden.x, y: hidden.y + round.ring + 0.2 })).toBe('close')
    expect(round.look({ x: hidden.x, y: hidden.y + round.ring - 0.1 })).toBe('found')
  })

  it('draws lines for him after he lost a lot, and stops when he wins', () => {
    const round = start()
    round.again()
    expect(round.helped).toHaveLength(0)
    round.again()
    expect(round.helped).toHaveLength(1)
    round.again()
    expect(round.helped).toHaveLength(2)
    expect(round.next()).toBe(true)
    expect(round.helped).toHaveLength(0)
  })

  it('straightens a line that is nearly right, but not a wrong one', () => {
    const [ice] = start().sky.ice
    const { angle } = lineOf(ice)
    expect(straighten(ice, angle + 0.1).angle).toBe(angle)
    expect(straighten(ice, angle + 0.5).angle).toBe(angle + 0.5)
    expect(angleTo(ice.home, along(lineOf(ice), 3))).toBeCloseTo(angle)
  })

  it('knows which lines are aligned, also when one stops at the big planet', () => {
    const { ice, planet } = new TugRound(first, 2, sameEveryTime()).sky
    for (const ball of ice) for (const helps of [true, false]) {
      const { angle } = lineOf(ball)
      expect(isAligned(ball, pencilLine(ball, angle + 0.1, planet, helps))).toBe(true)
      expect(isAligned(ball, pencilLine(ball, angle + 0.4, planet, helps))).toBe(false)
    }
  })

  it('straightens more, and stops lines at the big planet, but only with help', () => {
    const { ice, planet } = new TugRound(first, 2, sameEveryTime()).sky
    const [hidden, wrong] = (['hidden', 'planet'] as const).map((by) => ice.find((b) => b.by === by)!)
    const crooked = lineOf(hidden).angle + 0.3
    expect(pencilLine(hidden, crooked, planet, true)).toEqual(lineOf(hidden))
    expect(pencilLine(hidden, crooked, planet, false).angle).toBe(crooked)
    const line = pencilLine(wrong, lineOf(wrong).angle, planet, true)
    expect(far(along(line, line.long!), planet!)).toBeCloseTo(0.5)
    expect(pencilLine(wrong, lineOf(wrong).angle, planet, false).long).toBeUndefined()
    // A line that is really wrong does not tell him anything.
    expect(pencilLine(wrong, lineOf(wrong).angle + 1, planet, true).long).toBeUndefined()
  })

  it('helps with the lines only on one star', () => expect([1, 2, 3].map(helpsWithLines)).toEqual([true, false, false]))

  it('knows which ball is under his finger', () => {
    const [ice, other] = start().sky.ice
    expect(iceUnder(ice.home, [other, ice])).toBe(ice)
    expect(iceUnder(ice.now, [other, ice])).toBe(ice)
    expect(iceUnder({ x: 99, y: 99 }, [other, ice])).toBeUndefined()
  })

  it.each(second.map((_, done) => done))('lets him point at an empty spot and drop a probe there on map %i of two stars', (done) => {
    const round = new TugRound(second, done, sameEveryTime())
    const at = { x: 99, y: 99 }
    expect(iceUnder(at, round.sky.ice)).toBeUndefined()
    const probe = round.drop(at)
    expect(iceUnder(at, round.sky.ice)).toBe(probe)
  })

  it('gives him probes that are tugged like the ice, until they are gone', () => {
    const round = new TugRound(second, 0, sameEveryTime())
    const probe = round.drop({ x: 0, y: 0 })
    expect(probe).toMatchObject({ probe: true, by: 'hidden' })
    expect(angleTo(probe.home, probe.now)).toBeCloseTo(angleTo(probe.home, round.sky.hidden))
    expect(round.sky.ice).toContain(probe)
    round.drop({ x: 1, y: 1 })
    expect(round.probes).toBe(0)
    expect(() => round.drop({ x: 0, y: 0 })).toThrow()
    round.again()
    expect(round.probes).toBe(2)
  })

  it('sees more in one look with the super-cold camera from Triton', () => {
    expect(new TugRound(first, 0, sameEveryTime(), true).ring).toBeGreaterThan(start().ring)
  })
})

describe('pretend players', () => {
  const runs = { 'one star': first, 'two stars': second, 'three stars': third }
  const rate = (player: Parameters<typeof winRate>[0], maps = first, games = RUNS) => winRate(player, maps, sameEveryTime(), games)

  describe.each(Object.entries(runs))('with %s', (_, maps) => {
    it('win by thinking', () => {
      expect(rate(detective(), maps, 100)).toBeGreaterThanOrEqual(0.97)
    }, 30000)

    it.each([
      ['tap anywhere', guesser, 0.01],
      ['look at the ice', looksAtIce, 0.02],
      ['look between the ice', looksBetween, 0.02],
      ['follow only one line', followsOne, 0.15],
    ] as const)('nearly never win if they %s', (_, player, most) => {
      expect(rate(player, maps)).toBeLessThanOrEqual(most)
    })
  })

  it('may draw a bit crooked, as long as they think', () => expect(rate(detective(5))).toBeGreaterThan(0.98))

  it('nearly always win one star by drawing crooked lines and looking where they meet, but only with help', () => {
    expect(rate(beginner(true), first, 1000)).toBeGreaterThan(0.93)
    expect(rate(beginner(false), first, 1000)).toBeLessThan(0.45)
  }, 30000)

  it('need to choose good spots for their probes', () => expect(rate(crossesAll, second)).toBeLessThan(0.2))

  it('never win three stars by looking where the world is tonight', () => {
    expect(rate(forgetsNights, third, 50)).toBe(0)
    expect(rate(crossesAll, third)).toBe(0)
    expect(rate(forgetsClouds, third, 50)).toBe(0)
  }, 30000)
})
