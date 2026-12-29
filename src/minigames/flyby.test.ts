import { describe, expect, it } from 'vitest'
import type { Flyby, FlybyRules } from '../content/place'
import { pluto } from '../content/pluto'
import { aimAt, apart, heartAngle, isTooClose, MOONS, moonAngle, moonAt, ORBITS, probeAt, sightAlong, troubleWith, type Board, type Wish } from './flybyBoard'
import { deal } from './flybyDeal'
import { emptyPlan, flyPlan, inPicture, missingFrom, shotsIn } from './flybyPlan'
import { beginner, counter, dabbler, hurrier, planner, robotsNeeded, tapper, type Player } from './flybyPlayers'
import { FlybyRound, ROBOTS } from './flybyRules'
import { luckOfHurrying, optionsOf, solutions } from './flybyThinking'
import { dice } from './dice'
import { LEVELS_FOR } from './puzzleStars'

const { levels } = pluto.puzzle as FlybyRules
const flights = levels.flatMap((level, i) => level.map((flight, at) => ({ name: `${i + 1} star, flight ${at + 1}`, stars: i + 1, flight })))
const BOARDS = 12
const GAMES = 25

/** The same boards for every test. */
const dealt = new Map<Flyby, FlybyRound[]>()
function roundsOf(flight: Flyby): FlybyRound[] {
  const random = dice(21)
  const rounds = dealt.get(flight) ?? Array.from({ length: BOARDS }, () => new FlybyRound([flight], 0, false, random))
  dealt.set(flight, rounds)
  return rounds
}

/** How often this player gets every picture before the robots run out. */
function winRate(flight: Flyby, makePlayer: (random: () => number) => Player): number {
  const player = makePlayer(dice(5))
  const wins = roundsOf(flight).flatMap((round) =>
    Array.from({ length: GAMES }, () => {
      Object.assign(round, { at: 0, robots: ROBOTS, over: false, plan: emptyPlan(round.board) })
      return robotsNeeded(round, player) <= ROBOTS
    }),
  )
  return wins.filter(Boolean).length / wins.length
}

/** Winning a whole run, without ever losing a flight. */
const wholeRun = (stars: number, makePlayer: (random: () => number) => Player): number =>
  levels[stars - 1].reduce((chance, flight) => chance * winRate(flight, makePlayer), 1)

it('takes three flights for one star, and as many as every other puzzle for two and three', () => {
  expect(levels.map((level) => level.length)).toEqual([3, LEVELS_FOR[2], LEVELS_FOR[3]])
})

describe.each([1, 2, 3])('pretend players in the run for star %i', (stars) => {
  it('always win if they think it through', () => {
    expect(wholeRun(stars, () => planner)).toBe(1)
  })
  it('nearly never win if they tap at random', () => {
    expect(wholeRun(stars, tapper)).toBeLessThan(0.001)
  })
  it.runIf(stars > 1)('hardly ever win if they take whatever they see first', () => {
    expect(wholeRun(stars, hurrier)).toBeLessThan([0.06, 0.01][stars - 2])
  })
  it.runIf(stars > 1)('win a lot less if they know the rules, but do not think ahead', () => {
    expect(wholeRun(stars, dabbler)).toBeLessThan([0.3, 0.05][stars - 2])
  })
})

describe('a beginner in the run for one star', () => {
  it('always wins by going from stop to stop, and taking any picture in the light', () => {
    expect(wholeRun(1, hurrier)).toBe(1)
  })
  it('usually wins, even if one picture in five is in the dark', () => {
    expect(wholeRun(1, beginner)).toBeGreaterThan(0.75)
  })
})

describe('the run for two stars', () => {
  it('is usually won flight by flight by someone who starts with whoever has the fewest dots', () => {
    for (const flight of levels[1]) expect(winRate(flight, counter)).toBeGreaterThan(0.6)
  })
  it('starts with a flight that forgives going from stop to stop, but later ones do not', () => {
    expect(winRate(levels[1][0], hurrier)).toBeGreaterThan(0.75)
    for (const flight of levels[1].slice(3)) expect(winRate(flight, hurrier)).toBeLessThan(0.5)
  })
})

describe.each(flights)('$name', ({ stars, flight }) => {
  it('has enough plans that work, and is not too easy for someone in a hurry, except for a beginner', () => {
    for (const { board, answer } of roundsOf(flight)) {
      expect(solutions(board, flight.ways).length).toBe(flight.ways)
      if (flight.gentle) expect(luckOfHurrying(board)).toBeCloseTo(1)
      else expect(luckOfHurrying(board)).toBeLessThanOrEqual(flight.luck!)
      expect(missingFrom(board, answer)).toEqual([])
      expect(shotsIn(answer)).toBeLessThanOrEqual(flight.film)
    }
  })
  it('never depends on a hair', () => {
    for (const { board } of roundsOf(flight)) {
      for (let stop = 0; stop < board.stops; stop++) for (const wish of board.wishes) expect(isTooClose(board, wish, stop)).toBe(false)
      if (board.turn >= 180) continue
      const aims = optionsOf(board).flatMap((options, stop) => options.map(({ aim }) => ({ aim, stop })))
      for (const a of aims) for (const b of aims) if (b.stop > a.stop) expect(Math.abs(apart(a.aim, b.aim) - board.turn * (b.stop - a.stop))).toBeGreaterThan(3)
    }
  })
  it.runIf(stars === 3)('needs two of them in one picture', () => {
    for (const { board } of roundsOf(flight)) for (const plan of solutions(board, 5)) expect(flyPlan(board, plan).some(({ got }) => got.length > 1)).toBe(true)
  })
  it.runIf(stars < 3)('never has two of them in one picture, because nobody told him about that yet', () => {
    expect(flight.film).toBe(flight.wishes.length)
    for (const { board } of roundsOf(flight)) for (const { got } of optionsOf(board).flat()) expect(got).toHaveLength(1)
  })
})

it('has all five moons in it from the first star on', () => {
  for (const level of levels) for (const moon of MOONS) expect(level.some(({ wishes }) => wishes.includes(moon))).toBe(true)
})

it('only asks for the heart after the first star', () => {
  expect(levels.map((level) => level.some(({ wishes }) => wishes.includes('heart')))).toEqual([false, true, true])
})

describe('the moons', () => {
  const { board } = deal(levels[2][6], dice(3))

  it('go around in the real order, and the close ones are faster', () => {
    const steps = MOONS.map((moon) => moonAngle(board, moon, 1) - moonAngle(board, moon, 0))
    expect(steps).toEqual([...steps].sort((a, b) => b - a))
    expect(steps[0] / steps[4]).toBeCloseTo(ORBITS.hydra.days / ORBITS.charon.days)
  })
  it('never let Charon see the heart', () => {
    for (let stop = 0; stop < board.stops; stop++) expect(apart(heartAngle(board, stop), moonAngle(board, 'charon', stop))).toBeCloseTo(180)
  })
  it('have a robot that flies straight past them', () => {
    const [first, last] = [probeAt(board, 0), probeAt(board, board.stops - 1)]
    expect(first.y).toBe(last.y)
    expect(first.x).toBe(-last.x)
  })
})

describe('the camera', () => {
  /** Charon is always down on the left, and slow turning takes one stop for each 40 degrees. */
  const board: Board = { start: { charon: 180, styx: 90, nix: 90, kerberos: 200, hydra: 265 }, stops: 6, turn: 40, wishes: ['charon', 'styx', 'nix', 'heart'], film: 3 }

  it('cannot see through Pluto or Charon', () => {
    const from = 2
    for (const wish of MOONS) {
      const direction = aimAt(board, wish, from)
      const probe = probeAt(board, from)
      const moon = moonAt(board, wish, from)
      const away = Math.hypot(moon.x - probe.x, moon.y - probe.y)
      const seen = !troubleWith(board, wish, from)
      // What he sees in the light is what counts. Charon is big, so the light stops at its near side.
      expect(sightAlong(board, from, direction) + (wish === 'charon' ? ORBITS.charon.size : 0) >= away - 0.01).toBe(seen)
    }
  })
  it('takes blurry pictures if it has to turn too far', () => {
    const plan = emptyPlan(board)
    const options = optionsOf(board).flatMap((list, stop) => list.map((option) => ({ ...option, stop })))
    const [a, b] = options.flatMap((one) => options.filter((two) => two.stop === one.stop + 1 && apart(one.aim, two.aim) > board.turn).map((two) => [one, two]))[0]
    plan[a.stop] = a.aimed
    plan[b.stop] = b.aimed
    const [first, second] = flyPlan(board, plan)
    expect([first.trouble, second.trouble]).toEqual([undefined, 'blurry'])
    expect(second.got).toEqual([])
  })
  it('gets two moons in one picture if they line up', () => {
    // Styx and Nix start in the same direction from Pluto, so somewhere they are close together.
    const pairs = Array.from({ length: board.stops }, (_, stop) => (['styx', 'nix'] as Wish[]).map((wish) => inPicture(board, wish, stop)))
    for (const [byStyx, byNix] of pairs) expect(byStyx.includes('nix') && byStyx.includes('styx')).toBe(byNix.includes('styx') && byNix.includes('nix'))
  })
})

describe('a run', () => {
  const start = (stars: number, at = 0) => new FlybyRound(levels[stars - 1], at, stars > 1, dice(9))
  const lose = (round: FlybyRound): void => {
    while (!round.over) round.finish(round.launch())
  }
  const pass = (round: FlybyRound): void => {
    planner(round)
    round.finish(round.launch())
    if (!round.won) round.next()
  }

  it('gives three robots for the same moons', () => {
    const round = start(1)
    const { board } = round
    for (let i = 1; i < ROBOTS; i++) {
      round.finish(round.launch())
      expect([round.robots, round.over]).toEqual([ROBOTS - i, false])
    }
    round.finish(round.launch())
    expect(round.over).toBe(true)
    expect(round.board).toBe(board)
  })
  it('keeps his plan after a bad flight, and marks what went wrong', () => {
    const round = start(1)
    const stop = round.plan.findIndex((_, at) => troubleWith(round.board, 'hydra', at))
    round.aim(stop, 'hydra')
    round.finish(round.launch())
    expect([...round.bad]).toEqual([stop])
    expect(round.plan[stop]).toBe('hydra')
    round.aim(stop, undefined)
    expect(round.bad.size).toBe(0)
  })
  it('helps more after each lost flight', () => {
    const round = start(1)
    expect([round.showsDots, round.gift]).toEqual([false, undefined])
    lose(round)
    round.again()
    expect([round.at, round.showsDots, round.gift]).toEqual([0, true, undefined])
    lose(round)
    round.again()
    expect(round.plan[round.gift!]).toBe(round.answer[round.gift!])
    expect(shotsIn(round.plan)).toBe(1)
  })
  it('can show the dots from the start, and then the first loss brings the planned picture', () => {
    const round = new FlybyRound(levels[1], 0, true, dice(9), true)
    expect([round.showsDots, round.gift, round.lostHere]).toEqual([true, undefined, false])
    lose(round)
    round.again()
    expect(round.plan[round.gift!]).toBe(round.answer[round.gift!])
    expect(round.lostHere).toBe(true)
  })
  it.each([2, 3])('goes back just one flight in the long run for %i stars, and keeps the help he had', (stars) => {
    const round = start(stars, 2)
    lose(round)
    // Right away, so leaving is not a way around it.
    expect([round.at, round.kept]).toEqual([2, 1])
    round.again()
    expect([round.at, round.kept, round.showsDots]).toEqual([1, 1, false])
    pass(round)
    expect([round.at, round.showsDots]).toEqual([2, true])
  })
  it('never goes back in the short run, or before the first flight', () => {
    for (const round of [start(1, 1), start(3)]) {
      const { at } = round
      lose(round)
      round.again()
      expect(round.at).toBe(at)
    }
  })
  it('counts a flight that he only gets with his last robot', () => {
    const round = start(2, 1)
    for (let i = 1; i < ROBOTS; i++) round.finish(round.launch())
    pass(round)
    expect([round.at, round.kept, round.robots]).toEqual([2, 2, ROBOTS])
  })
  it('is won after the last flight', () => {
    const round = start(1)
    for (const _ of levels[0]) pass(round)
    expect(round.won).toBe(true)
  })
})
