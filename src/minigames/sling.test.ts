import { describe, expect, it } from 'vitest'
import type { SlingTwist } from '../content/place'
import { dice } from './landPlayers'
import { BOARD, fly, near, nearMiss, PLANET, speedOf, STEP, whereAt, whyMissed, type Level, type Shot } from './slingGravity'
import { dealLevels } from './slingLevels'
import { LEVELS_FOR } from './puzzleStars'
import { careless, guesser, learner, playRound, straightShooter, toRing, type Player } from './slingPlayers'
import { SlingRound, type Box } from './slingRules'

const GAMES = 300
const DEGREES = Math.PI / 180
/** One star, two stars and three stars. */
const TWISTS: SlingTwist[] = ['bend', 'stop', 'orbit']
const levels = TWISTS.flatMap((twist) => [
  ...dealLevels(twist, () => 0).map(({ id, level }) => [`${id} as drawn`, level] as const),
  ...dealLevels(twist, () => 0.9).map(({ id, level }) => [`${id} upside down`, level] as const),
])
const hits = (level: Level, shot: Shot): boolean => fly(level, shot).end === 'gate'

function winRate(twist: SlingTwist, makePlayer: (random: () => number) => Player, seed = 11): number {
  const random = dice(seed)
  const wins = Array.from({ length: GAMES }, () => playRound(SlingRound.deal(twist, random), makePlayer(random)))
  return wins.filter(Boolean).length / GAMES
}

/** The widest run of angles that all go through the gate at this power, in degrees. */
function widest(level: Level, power: number): number {
  let run = 0
  let best = 0
  for (let angle = -90; angle <= 90; angle += 0.5) {
    run = hits(level, { angle: angle * DEGREES, power }) ? run + 0.5 : 0
    best = Math.max(best, run)
  }
  return best
}

describe.each(TWISTS)('pretend players at the level %s', (twist) => {
  it('always win if they learn from their last path', () => {
    expect(winRate(twist, (random) => learner(random))).toBe(1)
  })
  it('nearly always win if they learn, but have shaky hands', () => {
    expect(winRate(twist, (random) => learner(random, 3))).toBeGreaterThan(0.9)
  })
  it('nearly always lose if they throw at random', () => {
    expect(winRate(twist, guesser)).toBeLessThan(0.05)
  })
  it('never win if they aim at the ring and forget about gravity', () => {
    expect(winRate(twist, straightShooter)).toBe(0)
  })
})

it('takes four gates for one star, and as many as every other puzzle for two and three', () => {
  const [one, two, three] = TWISTS.map((twist) => dealLevels(twist).length)
  expect([one, two, three]).toEqual([4, LEVELS_FOR[2], LEVELS_FOR[3]])
})

it('gets clearly harder with every star for players who forget what they tried', () => {
  const [one, two, three] = TWISTS.map((twist) => winRate(twist, (random) => careless(random)))
  expect(one).toBeGreaterThan(two + 0.15)
  expect(two).toBeGreaterThan(three + 0.03)
})

describe.each(levels)('the level %s', (_, level) => {
  it('has a winning zone that small hands can hit', () => {
    const powers = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
    // Wide enough at three strengths in a row, or a quarter of the whole pull.
    const wide = powers.map((power) => widest(level, power) >= 6)
    expect(wide.some((_, i) => wide[i] && wide[i + 1] && wide[i + 2])).toBe(true)
  })
  it('cannot be won by aiming straight at the ring', () => {
    for (const power of [0, 0.25, 0.5, 0.75, 1]) {
      for (const off of [-4, 0, 4]) expect(hits(level, { angle: toRing(level) + off * DEGREES, power })).toBe(false)
    }
  })
  it('keeps everything on the board and apart', () => {
    const things = [{ x: 0, y: 0, r: PLANET }, { ...level.from, r: 0.7 }, level.gate, ...(level.stop ? [level.stop] : []), ...level.moons]
    for (const [i, a] of things.entries()) {
      expect(Math.abs(a.x)).toBeLessThan(BOARD.x)
      expect(Math.abs(a.y) + a.r).toBeLessThanOrEqual(BOARD.y)
      for (const b of things.slice(i + 1)) expect(near(a, b)).toBeGreaterThan(a.r + b.r + 0.2)
    }
  })
})

describe.each(levels.filter(([, level]) => level.orbit))('the moving level %s', (_, level) => {
  it('never moves a ring or a moon out of the picture or into each other', () => {
    for (let seconds = 0; seconds < 9; seconds += 0.1) {
      const gate = whereAt(level, level.gate, seconds)
      expect(Math.abs(gate.y) + gate.r).toBeLessThanOrEqual(BOARD.y)
      for (const moon of level.moons) expect(near(gate, whereAt(level, moon, seconds))).toBeGreaterThan(1)
    }
  })
})

describe('every miss points the right way', () => {
  // Starting at the planet and turning away from it: too close, then right, then too far. That matters most when there
  // is more to find out than one aim, so for two and three stars.
  it.each(levels.filter(([, { stop, orbit }]) => stop || orbit))('in %s', (_, level) => {
    const toPlanet = Math.atan2(-level.from.y, -level.from.x)
    for (const power of [0, 0.25, 0.5, 0.75, 1]) {
      for (const side of [1, -1]) {
        const ends = Array.from({ length: 30 }, (_, i) => {
          const flight = fly(level, { angle: toPlanet + side * (15 + i * 2) * DEGREES, power })
          return flight.end === 'gate' ? 'right' : flight.end === 'planet' ? 'tooMuch' : whyMissed(level, flight).how
        })
        if (!ends.includes('right')) continue
        expect(ends.slice(0, ends.indexOf('right'))).not.toContain('tooLittle')
        expect(ends.slice(ends.lastIndexOf('right'))).not.toContain('tooMuch')
      }
    }
  })
})

describe('gravity', () => {
  const open: Level = { from: { x: -6, y: -2 }, gate: { x: 99, y: 99, r: 0 }, moons: [] }
  /** How many degrees the path has turned by the end. */
  const turn = (shot: Shot): number => {
    const { path } = fly(open, shot)
    const [a, b] = path.slice(-2)
    return (Math.atan2(b.y - a.y, b.x - a.x) - shot.angle) / DEGREES
  }

  it('flies the same way every time', () => {
    const shot = { angle: -0.2, power: 0.7 }
    expect(fly(open, shot)).toEqual(fly(open, shot))
  })
  it('bends a close pass more than a far one', () => {
    const turns = [-10, -20, -30, -40].map((angle) => turn({ angle: angle * DEGREES, power: 1 }))
    expect(turns).toEqual([...turns].sort((a, b) => b - a))
    expect(turns[0]).toBeGreaterThan(turns[3] + 10)
  })
  it('bends a soft throw more than a hard one', () => {
    expect(turn({ angle: -0.4, power: 0.5 })).toBeGreaterThan(turn({ angle: -0.4, power: 1 }) + 5)
  })
  it('speeds the probe up on the way in, and slows it down again on the way out', () => {
    const { path } = fly(open, { angle: -0.2, power: 1 })
    const speeds = path.slice(1).map((p, i) => near(p, path[i]) * 60)
    const fastest = Math.max(...speeds)
    expect(fastest).toBeGreaterThan(speedOf(1) * 1.4)
    // As far from the planet as where it started, it is as fast as when it started.
    const out = path.findIndex((p, i) => i > speeds.indexOf(fastest) && Math.hypot(p.x, p.y) >= Math.hypot(6, 2))
    expect(speeds[out]).toBeCloseTo(speedOf(1), 1)
  })
  it('says whether a miss turned too much or too little', () => {
    const [far] = dealLevels('bend', () => 0)
    const wide = { angle: -45 * DEGREES, power: 1 }
    // As close to the planet as he can get.
    const tight = { angle: 0, power: 1 }
    while (fly(far.level, tight).end === 'planet') tight.angle -= 0.5 * DEGREES
    expect(fly(far.level, wide).end).toBe('lost')
    expect(whyMissed(far.level, fly(far.level, wide)).how).toBe('tooLittle')
    expect(fly(far.level, tight).end).toBe('lost')
    expect(whyMissed(far.level, fly(far.level, tight)).how).toBe('tooMuch')
  })
})

describe('two rings', () => {
  const [{ level }] = dealLevels('stop', () => 0)
  const stopless: Level = { ...level, stop: undefined }

  it('only opens the gate after the blue ring', () => {
    const shots = Array.from({ length: 160 }, (_, i) => ({ angle: (i - 80) * DEGREES, power: 1 }))
    const past = shots.filter((shot) => hits(stopless, shot) && !hits(level, shot))
    expect(past.length).toBeGreaterThan(0)
    for (const shot of past) expect(whyMissed(level, fly(level, shot)).ring).toBe('stop')
  })
})

describe('moons that move', () => {
  const [{ level }] = dealLevels('orbit', () => 0)

  it('go around in circles, and the close ones are faster', () => {
    const [close, far] = [2, 4].map((x) => whereAt(level, { x, y: 0, r: 1 }, 1))
    expect([Math.hypot(close.x, close.y), Math.hypot(far.x, far.y)]).toEqual([expect.closeTo(2), expect.closeTo(4)])
    // A year is longer farther out: twice as far takes 2.8 times as long.
    expect(Math.atan2(close.y, close.x) / Math.atan2(far.y, far.x)).toBeCloseTo(2 ** 1.5)
  })
  it('fly just like a probe would, without any engine', () => {
    // A probe thrown sideways at the speed of a moon stays beside it.
    const open: Level = { from: { x: 0, y: 0 }, gate: { x: 99, y: 99, r: 0 }, moons: [], orbit: 1 }
    const x = -30 / speedOf(1) ** 2
    const { path } = fly({ ...open, from: { x, y: 0 } }, { angle: -Math.PI / 2, power: 1 })
    const moon = whereAt(open, { x, y: 0, r: 0 }, 60 * STEP)
    expect(near(path[60], moon)).toBeLessThan(0.05)
  })
  it('show where the gate was when he missed it', () => {
    const flight = fly(level, { angle: toRing(level), power: 1 })
    const { step, where } = nearMiss(level, flight)
    expect(where).toEqual(whereAt(level, level.gate, step * STEP))
    expect(near(where, level.gate)).toBeGreaterThan(0.5)
  })
})

describe('a round', () => {
  const miss = { angle: Math.PI, power: 1 }
  const lose = (round: SlingRound): void => {
    while (!round.over) round.finish(round.shoot(miss))
  }
  /** Goes on to the next gate, like after a perfect throw. */
  const pass = (round: SlingRound): void => {
    round.shoot(miss)
    round.finish({ path: [], end: 'gate' })
  }

  it('ends when the probes run out, and then helps a little more', () => {
    const round = SlingRound.deal('bend')
    const [probes, gate, preview] = [round.probes, round.level.gate.r, round.preview(miss).length]
    for (const _ of [1, 2]) pass(round)
    lose(round)
    round.again()
    expect(round.at).toBe(0)
    expect(round.probes).toBe(probes + 1)
    expect(round.level.gate.r).toBeGreaterThan(gate)
    expect(round.preview(miss).length).toBeGreaterThan(preview)
  })
  it.each(['stop', 'orbit'] as const)('for more stars (%s) goes back just one gate, and keeps the help he had', (twist) => {
    const round = SlingRound.deal(twist, () => 0)
    const probes = round.probes
    for (const _ of [1, 2, 3]) pass(round)
    lose(round)
    const { r } = round.level.gate
    expect(round.goesBackOne).toBe(true)
    round.again()
    expect(round.at).toBe(2)
    expect(round.probes).toBeGreaterThan(probes)
    pass(round)
    expect(round.level.gate.r).toBe(r)
  })
  it.each(['stop', 'orbit'] as const)('for more stars (%s) stays at the first gate if he loses there', (twist) => {
    const round = SlingRound.deal(twist)
    lose(round)
    expect(round.goesBackOne).toBe(false)
    round.again()
    expect(round.at).toBe(0)
  })
  it.each(['stop', 'orbit'] as const)('for more stars (%s) never lets him save up a big pile of probes', (twist) => {
    const round = SlingRound.deal(twist)
    while (!round.won) {
      pass(round)
      expect(round.probes).toBeLessThanOrEqual(10)
    }
  })
  it.each(['stop', 'orbit'] as const)('for more stars (%s) can go on in the middle, with a fair box of probes', (twist) => {
    const later = SlingRound.deal(twist)
    const { probes } = later
    later.goOnAt(3)
    expect([later.at, later.kept]).toEqual([3, 3])
    expect(later.probes).toBeGreaterThan(probes)
    expect(later.probes).toBeLessThanOrEqual(10)
    expect(later.last).toBeUndefined()
    const random = dice(5)
    for (let done = 1; done < later.lessons.length; done++) {
      const wins = Array.from({ length: 60 }, () => {
        const round = SlingRound.deal(twist, random)
        round.goOnAt(done)
        return playRound(round, learner(random))
      })
      expect(wins.filter(Boolean).length).toBe(60)
    }
  })
  it('counts a loss right away, so leaving is not a way around it', () => {
    const round = SlingRound.deal('orbit')
    round.goOnAt(4)
    lose(round)
    expect([round.at, round.kept]).toEqual([4, 3])
    round.again()
    expect([round.at, round.kept]).toEqual([3, 3])
  })
  it('never shows the whole path to the gate, however much it helps', () => {
    const box: Box = { start: 20, bonus: 0, most: 20, help: 9, backOne: true }
    // A moving gate is somewhere else by then, so its place gives nothing away.
    for (const [, level] of levels.filter(([, { orbit }]) => !orbit)) {
      const round = new SlingRound([{ id: 'far', level }], box)
      expect(near(level.from, level.gate)).toBeGreaterThan(6)
      for (let i = 0; i < 12; i++) round.finish({ path: [], end: 'lost' })
      const seen = round.preview({ angle: miss.angle + Math.PI * 0.8, power: 1 })
      expect(seen.length).toBeGreaterThan(5)
      expect(near(seen[seen.length - 1], level.from)).toBeLessThan(6)
    }
  })
  it('remembers his last path at every gate, even after a lost round', () => {
    const round = SlingRound.deal('bend', () => 0)
    const good = { angle: -20 * DEGREES, power: 1 }
    round.finish(round.shoot(good))
    expect(round.at).toBe(1)
    expect(round.last).toBeUndefined()
    round.again()
    expect(round.last?.shot).toEqual(good)
  })
})
