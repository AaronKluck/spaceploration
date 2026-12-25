import { describe, expect, it } from 'vitest'
import { dice } from './landPlayers'
import { bend, BOARD, fly, near, PLANET, speedOf, type Level, type Shot } from './slingGravity'
import { dealLevels } from './slingLevels'
import { guesser, learner, playRound, straightShooter, toGate, type Player } from './slingPlayers'
import { SlingRound } from './slingRules'

const GAMES = 300
const DEGREES = Math.PI / 180
const levels = [...dealLevels(() => 0), ...dealLevels(() => 0.9)].map(({ id, level }, i) => [`${id} ${i < 4 ? 'as drawn' : 'upside down'}`, level] as const)
const hits = (level: Level, shot: Shot): boolean => fly(level, shot).end === 'gate'

function winRate(makePlayer: (random: () => number) => Player, seed = 11): number {
  const random = dice(seed)
  const wins = Array.from({ length: GAMES }, () => playRound(new SlingRound(dealLevels(random)), makePlayer(random)))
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

describe('pretend players', () => {
  it('always win if they learn from their last path', () => {
    expect(winRate((random) => learner(random))).toBe(1)
  })
  it('nearly always win if they learn, but have shaky hands', () => {
    expect(winRate((random) => learner(random, 3))).toBeGreaterThan(0.9)
  })
  it('nearly always lose if they throw at random', () => {
    expect(winRate(guesser)).toBeLessThan(0.05)
  })
  it('never win if they aim at the gate and forget about gravity', () => {
    expect(winRate(straightShooter)).toBe(0)
  })
})

describe.each(levels)('the level %s', (_, level) => {
  it('has a winning zone that small hands can hit', () => {
    const powers = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]
    // Wide enough at three strengths in a row, or a quarter of the whole pull.
    const wide = powers.map((power) => widest(level, power) >= 6)
    expect(wide.some((_, i) => wide[i] && wide[i + 1] && wide[i + 2])).toBe(true)
  })
  it('cannot be won by aiming straight at the gate', () => {
    for (const power of [0, 0.25, 0.5, 0.75, 1]) {
      for (const off of [-4, 0, 4]) expect(hits(level, { angle: toGate(level) + off * DEGREES, power })).toBe(false)
    }
  })
  it('keeps everything on the board and apart', () => {
    const things = [{ x: 0, y: 0, r: PLANET }, { ...level.from, r: 0.7 }, level.gate, ...level.moons]
    for (const [i, a] of things.entries()) {
      expect(Math.abs(a.x)).toBeLessThan(BOARD.x)
      expect(Math.abs(a.y) + a.r).toBeLessThanOrEqual(BOARD.y)
      for (const b of things.slice(i + 1)) expect(near(a, b)).toBeGreaterThan(a.r + b.r + 0.2)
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
    const [far] = dealLevels(() => 0)
    const wide = { angle: -45 * DEGREES, power: 1 }
    // As close to the planet as he can get.
    const tight = { angle: 0, power: 1 }
    while (fly(far.level, tight).end === 'planet') tight.angle -= 0.5 * DEGREES
    expect(fly(far.level, wide).end).toBe('lost')
    expect(bend(far.level, fly(far.level, wide))).toBe('tooLittle')
    expect(fly(far.level, tight).end).toBe('lost')
    expect(bend(far.level, fly(far.level, tight))).toBe('tooMuch')
  })
})

describe('a round', () => {
  const miss = { angle: Math.PI, power: 1 }

  it('ends when the probes run out, and then helps a little more', () => {
    const round = new SlingRound()
    const [probes, gate, preview] = [round.probes, round.level.gate.r, round.preview(miss).length]
    while (!round.over) round.finish(round.shoot(miss))
    round.again()
    expect(round.at).toBe(0)
    expect(round.probes).toBe(probes + 1)
    expect(round.level.gate.r).toBeGreaterThan(gate)
    expect(round.preview(miss).length).toBeGreaterThan(preview)
  })
  it('never shows the whole path to the gate, however much it helps', () => {
    for (const [, level] of levels) {
      const round = new SlingRound([{ id: 'far', level }])
      const [start] = round.preview({ angle: toGate(level), power: 1 })
      expect(near(start, level.gate)).toBeGreaterThan(6)
      for (let i = 0; i < 12; i++) round.finish({ path: [], end: 'lost' })
      const seen = round.preview({ angle: miss.angle + Math.PI * 0.8, power: 1 })
      expect(seen.length).toBeGreaterThan(5)
      expect(near(seen[seen.length - 1], level.from)).toBeLessThan(6)
    }
  })
  it('remembers his last path at every gate, even after a lost round', () => {
    const round = new SlingRound(dealLevels(() => 0))
    const good = { angle: -20 * DEGREES, power: 1 }
    round.finish(round.shoot(good))
    expect(round.at).toBe(1)
    expect(round.last).toBeUndefined()
    round.again()
    expect(round.last?.shot).toEqual(good)
  })
})
