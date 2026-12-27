import { beforeAll, describe, expect, it } from 'vitest'
import type { RollRules, Wheel } from '../content/place'
import { places } from '../content/places'
import { isWon, keyOf, startOf, tumble, turn, type Board, type State, type Thing, type Way } from './rollBoard'
import { batteryFor, deal, type Deal } from './rollDeal'
import { peeker, planner, spinner, tapper, wins, type Player } from './rollPlayers'
import { CATCH, QUARTER, RollGrip } from './rollGrip'
import { dotsWin, goodLooks, luck, shortest } from './rollThinking'

const { levels } = places.uranus.puzzle as RollRules
const WHEELS = levels.flatMap((wheels, star) => wheels.map((wheel, i) => ({ star: star + 1, number: i + 1, wheel })))
const DEALS = 24

/** The same "random" numbers every time, so the tests never change their mind. */
function dice(seed: number): () => number {
  let n = seed
  return () => (n = (n * 48271) % 2147483647) / 2147483647
}

/** Boards are slow to make, so every test uses the same ones. */
const dealt = new Map<Wheel, Deal[]>()
function dealsOf(wheel: Wheel): Deal[] {
  if (!dealt.has(wheel)) {
    const random = dice(17)
    dealt.set(wheel, Array.from({ length: DEALS }, () => deal(wheel, random)))
  }
  return dealt.get(wheel)!
}

// Done first, with time to spare, so a busy computer does not make a test fail.
beforeAll(() => WHEELS.forEach(({ wheel }) => dealsOf(wheel)), 120_000)

const PLAYS = 40
const winRate = (wheel: Wheel, player: Player, misses = 0): number => {
  const random = dice(5)
  const plays = dealsOf(wheel).flatMap((round) => Array.from({ length: PLAYS }, () => wins(round, player, misses, random)))
  return plays.filter(Boolean).length / plays.length
}

describe.each(WHEELS)('wheel $number for star $star', ({ wheel }) => {
  it('is always won by planning ahead', () => expect(winRate(wheel, planner)).toBe(1))

  it('is hardly ever won by turning it any old way', () => {
    expect(winRate(wheel, tapper)).toBeLessThan(0.25)
    expect(winRate(wheel, spinner)).toBe(0)
  })

  it.runIf(wheel.gentle)('is always won by following the dots, if it is for beginners', () => {
    expect(dealsOf(wheel).every(({ board, answer }) => dotsWin(board, startOf(board), answer.length + 2))).toBe(true)
  })

  it('is dealt fairly', () => {
    for (const { board, answer } of dealsOf(wheel)) {
      expect(answer).toHaveLength(wheel.turns)
      const after = answer.reduce((state, way) => turn(board, state, way).state, startOf(board))
      expect(isWon(board, after)).toBe(true)
      expect(shortest(board, startOf(board), wheel.turns - 1)).toBeUndefined()
      // Nothing moves before his first turn.
      expect(tumble(board, startOf(board)).falls.every(({ steps, end }) => !end && new Set(steps).size === 1)).toBe(true)
      const count = (kind: Thing['kind']) => board.things.filter((thing) => thing.kind === kind).length
      expect([count('diamond'), count('rock'), count('bubble'), board.hot.size]).toEqual([wheel.diamonds, wheel.rocks ?? 0, wheel.bubbles ?? 0, wheel.hot ?? 0])
    }
  })
})

describe('a whole run', () => {
  /** How often a player gets through every wheel without a single miss. */
  const run = (star: number, player: Player) => levels[star - 1].reduce((chance, wheel) => chance * winRate(wheel, player), 1)

  it.each([1, 2, 3])('for star %i is never won by luck, and rarely by looking only one turn ahead', (star) => {
    expect(run(star, planner)).toBe(1)
    expect(run(star, tapper)).toBeLessThan(0.005)
    expect(run(star, peeker)).toBeLessThan(0.08)
  })

  it('gets harder with every star, for someone who does not plan', () => {
    const [one, two, three] = [1, 2, 3].map((star) => run(star, peeker))
    expect(two).toBeLessThan(one)
    expect(three).toBeLessThan(two)
  })

  it('is for beginners only with one star', () => {
    expect(levels.map((wheels) => wheels.filter((w) => w.gentle).length)).toEqual([3, 0, 0])
    const chance = (star: number) => levels[star - 1].reduce((all, wheel) => (all * dealsOf(wheel).filter(({ board, answer }) => dotsWin(board, startOf(board), answer.length + 2)).length) / DEALS, 1)
    expect(Math.max(chance(2), chance(3))).toBeLessThan(0.05)
  })

  it('has more wheels for more stars, and every star brings something new', () => {
    expect(levels.map((wheels) => wheels.length)).toEqual([3, 5, 7])
    expect(levels[0].some((w) => w.rocks || w.bubbles)).toBe(false)
    expect(levels[1].every((w) => w.bubbles && !w.rocks)).toBe(true)
    expect(levels[2].every((w) => w.rocks)).toBe(true)
  })

  it('gets a bigger battery after a miss, but luck is still not enough', () => {
    const [round] = dealsOf(levels[0][2])
    const turns = round.answer.length
    expect([0, 1, 2, 3, 9].map((misses) => batteryFor(round, misses) - turns)).toEqual([2, 3, 4, 5, 5])
    for (const { wheel } of WHEELS) expect(winRate(wheel, tapper, 9)).toBeLessThan(0.45)
  })
})

describe('the rules', () => {
  // A wheel of 5 squares across, without its corners.
  const at = (row: number, col: number) => row * 5 + col
  const board = (things: Thing[], more: Partial<Board> = {}): Board => ({ size: 5, walls: new Set(), hot: new Set(), box: at(0, 2), chimney: undefined, things, ...more })
  const play = (b: Board, ...ways: Way[]): State => ways.reduce((state, way) => turn(b, state, way).state, startOf(b))
  const diamond = (row: number, col: number): Thing => ({ kind: 'diamond', at: at(row, col) })
  const rock = (row: number, col: number): Thing => ({ kind: 'rock', at: at(row, col) })
  const bubble = (row: number, col: number): Thing => ({ kind: 'bubble', at: at(row, col) })

  it('things fall to the side that is down, and stop at walls', () => {
    const b = board([diamond(4, 2)], { walls: new Set([at(1, 3)]) })
    expect(play(b, 'right').at).toEqual([at(4, 3)])
    expect(play(b, 'right', 'right').at).toEqual([at(2, 3)])
  })

  it('a diamond in its hole wins, and a bubble has to be home too', () => {
    const b = board([diamond(4, 2)])
    const up = { ...startOf(b), down: 2 as const }
    expect(isWon(b, tumble(b, up).state)).toBe(true)
    const both = board([diamond(4, 2), bubble(0, 1)], { chimney: at(4, 1) })
    expect(isWon(both, tumble(both, { ...startOf(both), down: 2 }).state)).toBe(true)
  })

  it('a hot hole burns diamonds and pops bubbles, until a rock closes it', () => {
    const hot = new Set([at(2, 2)])
    const over = { down: 2 as const }
    const lone = board([diamond(4, 2)], { hot })
    expect(tumble(lone, { ...startOf(lone), ...over }).state.lost).toBe(true)
    const plugged = board([diamond(4, 2), rock(3, 2)], { hot })
    const { state, falls } = tumble(plugged, { ...startOf(plugged), ...over })
    expect([state.lost, falls[1].end, falls[0].end]).toEqual([false, 'closed', 'home'])
  })

  it('rocks are too big for the box, and stop what comes after them', () => {
    const b = board([diamond(4, 2), rock(3, 2)])
    const { state } = tumble(b, { ...startOf(b), down: 2 })
    expect(state.at).toEqual([at(2, 2), at(1, 2)])
  })

  it('the wrong hole ruins everything', () => {
    const b = board([bubble(1, 2)])
    expect(tumble(b, startOf(b)).falls[0].end).toBe('wrong')
    const c = board([diamond(1, 1)], { chimney: at(3, 1) })
    expect(tumble(c, startOf(c)).falls[0].end).toBe('wrong')
  })

  it('following the dots brings things home, stays off the hot hole, and does not go back', () => {
    const hot = board([diamond(4, 2)], { box: at(4, 3), hot: new Set([at(4, 1)]) })
    expect(goodLooks(hot, startOf(hot), [])).toEqual(['right'])
    const empty = board([diamond(4, 2)])
    expect(goodLooks(empty, startOf(empty), [])).toEqual(['left', 'right'])
    expect(goodLooks(empty, startOf(empty), [keyOf(empty, play(empty, 'left'))])).toEqual(['right'])
    // Only the wall is next to it, so there are no dots.
    const stuck = board([diamond(4, 2)], { walls: new Set([at(4, 1), at(4, 3)]) })
    expect(goodLooks(stuck, startOf(stuck), [])).toEqual([])
  })

  it('knows exactly how likely luck is', () => {
    const { board: b, answer } = dealsOf(levels[0][0])[0]
    const exact = luck(b, startOf(b), answer.length + 2)
    const random = dice(3)
    const games = 20_000
    const won = Array.from({ length: games }, () => wins({ board: b, answer }, tapper, 0, random)).filter(Boolean).length / games
    expect(Math.abs(won - exact)).toBeLessThan(0.015)
  })
})

describe('his finger on the wheel', () => {
  const RAD = Math.PI / 180
  /** The way a browser tells it: never more than half a circle either way. */
  const seen = (degrees: number) => Math.atan2(Math.sin(degrees * RAD), Math.cos(degrees * RAD))
  const sweep = (grip: RollGrip, from: number, to: number) => {
    const turned: number[] = []
    for (let at = from; at !== to; ) {
      at += Math.sign(to - from) * 5
      grip.follow(seen(at))
      turned.push(grip.turned)
    }
    return turned
  }

  it.each([1, -1])('stops at a quarter, even if the finger goes around twice (%i)', (side) => {
    const grip = new RollGrip(seen(0))
    const turned = sweep(grip, 0, side * 720)
    for (const at of turned.slice(17)) expect(at).toBeCloseTo(side * QUARTER)
    expect(grip.turns).toBe(side > 0 ? 'left' : 'right')
  })

  it('comes back as soon as the finger does', () => {
    const grip = new RollGrip(seen(0))
    sweep(grip, 0, 300)
    sweep(grip, 300, 270)
    expect(grip.turned).toBeCloseTo(QUARTER - 30 * RAD)
    sweep(grip, 270, 215)
    expect([grip.turned, grip.peeks, grip.turns]).toEqual([expect.closeTo(5 * RAD), undefined, undefined])
  })

  it.each([1, -1])('catches where it began when the finger comes back, and then turns the other way (%i)', (side) => {
    const grip = new RollGrip(seen(0))
    sweep(grip, 0, side * 60)
    for (const at of sweep(grip, side * 60, -side * 35).slice(12)) expect(at).toBeCloseTo(0)
    sweep(grip, -side * 35, -side * 60)
    expect(-side * grip.turned).toBeCloseTo(60 * RAD - CATCH)
    // And again on the way back.
    for (const at of sweep(grip, -side * 60, -side * 5).slice(5)) expect(at).toBeCloseTo(0)
  })

  it('does not catch when the finger only wobbles at the start', () => {
    const grip = new RollGrip(seen(0))
    sweep(grip, 0, 5)
    sweep(grip, 5, -40)
    expect(grip.turned).toBeCloseTo(-40 * RAD)
  })

  it('stays where it is while the finger crosses the middle', () => {
    const grip = new RollGrip(seen(0))
    sweep(grip, 0, 30)
    grip.follow(undefined)
    grip.follow(seen(210))
    expect(grip.turned).toBeCloseTo(30 * RAD)
  })
})
