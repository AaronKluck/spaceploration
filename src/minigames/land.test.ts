import { describe, expect, it } from 'vitest'
import { places } from '../content/places'
import { nearestColumn, newMaze, wayFrom } from './landMaze'
import { dice, follow, FRAME, guess, nearestHoles, playRound } from './landPlayers'
import { jumpOff, Landing, type News } from './landRules'

const ROUNDS = 100
/** How often a player lands, from 0 to 1. */
const rate = (play: () => string, rounds = ROUNDS) => Array.from({ length: rounds }, play).filter((news) => news === 'landed').length / rounds

const worlds = [
  ...Object.values(places).map(({ name, land, world }) => ({ name, gravity: land.gravity, air: world.air })),
  { name: 'an asteroid', gravity: 1.2, air: false },
  { name: 'a place with almost no gravity', gravity: 0.02, air: false },
]

describe.each(worlds)('the way down on $name', ({ gravity, air }) => {
  describe.each([1, 2, 3])('with %i ledges', (rows) => {
    const random = dice(rows)
    const setUp = () => {
      const maze = newMaze(rows, random)
      return { maze, landing: new Landing(gravity, air, maze) }
    }

    it('always works for someone who plans the way', () => {
      const plays = Array.from({ length: ROUNDS }, () => {
        const { maze, landing } = setUp()
        return { ...playRound(landing, follow(maze.route)), inRing: nearestColumn(landing.x) === maze.ring }
      })
      expect(plays.filter((p) => p.news !== 'landed' || !p.inRing || p.seconds > 25)).toEqual([])
    })

    it('nearly always works for a planner who reacts late', () => {
      const play = () => {
        const { maze, landing } = setUp()
        return playRound(landing, follow(maze.route, 0.25)).news
      }
      expect(rate(play)).toBeGreaterThan(0.9)
    })

    it('often fails for someone who does not look ahead', () => {
      const play = () => {
        const { maze, landing } = setUp()
        return playRound(landing, follow(nearestHoles(maze))).news
      }
      expect(rate(play)).toBeLessThan(0.75)
    })

    it.each([0, 0.15, 0.3, 0.5, 1])('usually fails when pressing at random, %f of the time', (press) => {
      expect(rate(() => playRound(setUp().landing, guess(press, random)).news)).toBeLessThan(0.15)
    })
  })
})

describe('mazes', () => {
  it('always have a way through, a turn and a trap', () => {
    for (let i = 0; i < 300; i++) {
      const maze = newMaze(1 + (i % 3))
      expect(maze.route.at(-1)).toEqual({ col: maze.ring, level: 0 })
      expect(maze.holes.every((level) => level[maze.ring])).toBe(false)
      const top = maze.holes[maze.rows - 1]
      const traps = top.filter((open, col) => open && !wayFrom(maze, { col, level: maze.rows - 1 }).length)
      expect(traps.length).toBeGreaterThan(0)
    }
  })
})

describe('landing', () => {
  const wait = (landing: Landing, news: News) => {
    for (let i = 0; i < 6000; i++) if (landing.update(FRAME) === news) return
    throw new Error(`never: ${news}`)
  }
  const start = (air = false) => {
    const landing = new Landing(1.6, air, newMaze(2))
    landing.press(true)
    landing.press(false)
    return landing
  }

  it('waits for him to look before he presses Go', () => {
    const landing = new Landing(1.6, false, newMaze(2))
    const { height } = landing
    for (let i = 0; i < 600; i++) landing.update(FRAME)
    expect(landing.height).toBe(height)
  })

  it('opens the parachute when asked, or by itself if he forgets', () => {
    const [asked, forgot] = [start(true), start(true)]
    while (!asked.canOpenChute) asked.update(FRAME)
    expect(asked.press(true)).toBe('chuteGood')
    wait(forgot, 'chuteLate')
  })

  it('takes fuel for burning and for bumps, and then goes back to the top', () => {
    const landing = start()
    landing.press(true)
    for (let i = 0; i < 60; i++) landing.update(FRAME)
    landing.press(false)
    expect(landing.cells).toBe(landing.tank - 2)
    const straightDown = new Landing(1.6, false, { ...newMaze(1), holes: [[false, false, false]] })
    straightDown.press(true)
    wait(straightDown, 'bump')
    expect(straightDown.cells).toBe(straightDown.tank - 2)
    wait(straightDown, 'deadEnd')
    wait(straightDown, 'again')
    expect(straightDown.mode).toBe('ready')
  })

  it('gets easier after misses: more fuel, and lights along the way', () => {
    const landing = start()
    const { tank } = landing
    const hints = [0, 1, 2].map(() => {
      landing.press(true)
      landing.press(true)
      wait(landing, 'again')
      return landing.hint.length
    })
    expect(landing.tank).toBe(tank + 3)
    expect(hints[0]).toBe(0)
    expect(hints[1]).toBeGreaterThan(0)
    expect(hints[2]).toBeGreaterThan(hints[1])
  })
})

describe('jumping', () => {
  const height = ({ speed, pull }: { speed: number; pull: number }) => speed ** 2 / 2 / pull
  const seconds = ({ speed, pull }: { speed: number; pull: number }) => (2 * speed) / pull

  it('is as high as real gravity allows', () => {
    expect(height(jumpOff(1))).toBeCloseTo(0.49, 2)
    expect(height(jumpOff(1 / 6))).toBeCloseTo(0.49 * 6, 1)
    expect(height(jumpOff(0.025))).toBeCloseTo(0.49 * 40, 0)
  })

  it('never takes ages', () => {
    expect(seconds(jumpOff(1 / 6))).toBeCloseTo(3.8, 1)
    expect(seconds(jumpOff(0.025))).toBeCloseTo(8)
  })
})
