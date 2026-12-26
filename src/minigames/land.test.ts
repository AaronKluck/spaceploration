import { describe, expect, it } from 'vitest'
import { hasGround, jumpsFromEarth, places, type PlaceId } from '../content/places'
import { levelAt, mazeAt } from './landLevel'
import { nearestColumn, newMaze, wayFrom, wrongTurnsIn, type Maze } from './landMaze'
import { dice, follow, FRAME, guess, nearestHoles, playRound } from './landPlayers'
import { jumpOff, Landing, type News } from './landRules'

const ROUNDS = 100
/** How often a player lands, from 0 to 1. */
const rate = (play: () => string, rounds = ROUNDS) => Array.from({ length: rounds }, play).filter((news) => news === 'landed').length / rounds

const worlds = [
  ...Object.values(places).filter(hasGround).map(({ name, land, world }) => ({ name, gravity: land.gravity, air: world.air })),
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
  it.each([2, 3])('make him turn between all of the %i ledges', (rows) => {
    for (let i = 0; i < 200; i++) {
      const { route } = newMaze(rows)
      const sideways = route.filter((spot, step) => step > 0 && route[step - 1].level === spot.level)
      const between = new Set(sideways.map(({ level }) => level).filter((level) => level > 0 && level < rows))
      expect(between.size).toBe(rows - 1)
    }
  })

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

describe('farther from Earth', () => {
  const jumps: Partial<Record<PlaceId, number>> = { moon: 1, mars: 2, venus: 2, vesta: 3, mercury: 3, ceres: 4, jupiter: 5, europa: 6, io: 6, ganymede: 6, callisto: 6, saturn: 6, titan: 7, enceladus: 7, mimas: 7, iapetus: 7, hyperion: 7, uranus: 7, miranda: 8, ariel: 8, umbriel: 8, titania: 8, oberon: 8, neptune: 8, triton: 9, pluto: 9, ruins: 10 }

  it('counts the worlds he has to visit first', () => {
    expect(Object.fromEntries(Object.keys(places).map((id) => [id, jumpsFromEarth(id as PlaceId)]))).toEqual(jumps)
  })

  it.each([1, 2, 3, 4, 5, 6, 7])('has enough ledges and wrong turns after %i jumps', (jump) => {
    const { ledges, wrongTurns } = levelAt(jump)
    for (let i = 0; i < 40; i++) {
      const maze = mazeAt(jump)
      expect(maze.rows).toBe(ledges)
      expect(wrongTurnsIn(maze)).toBeGreaterThanOrEqual(wrongTurns)
    }
  })

  it('is always harder for someone who does not look ahead, and never for a planner', () => {
    const [careless, careful] = [(maze: Maze) => nearestHoles(maze), (maze: Maze) => maze.route].map((plan) =>
      [1, 2, 3, 4, 5].map((jump) => {
        const random = dice(jump)
        return rate(() => {
          const maze = mazeAt(jump, random)
          return playRound(new Landing(1.6, false, maze), follow(plan(maze), 0.25)).news
        }, 150)
      }),
    )
    expect(careless).toEqual([...careless].sort((a, b) => b - a))
    expect(careless[4]).toBeLessThan(careless[0] / 2)
    expect(Math.min(...careful)).toBeGreaterThan(0.97)
  }, 20_000)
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

  /** One ledge, closed on the left. */
  const ledge: Maze = { ...newMaze(1), holes: [[false, true, true]], doors: [[true, true]] }
  /** Lands on a closed part of the top ledge. */
  const blunder = (maze: Maze, gravity = 1.6, air = false) => {
    const landing = new Landing(gravity, air, { ...maze, start: maze.holes[maze.rows - 1].indexOf(false) })
    landing.press(true)
    wait(landing, 'bump')
    return landing
  }

  const underChute = () => {
    const landing = start(true)
    while (!landing.canOpenChute) landing.update(FRAME)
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
    const onLedge = blunder(ledge)
    expect(onLedge.cells).toBe(onLedge.tank - 2)
    wait(onLedge, 'noFuel')
    wait(onLedge, 'again')
    expect(onLedge.mode).toBe('ready')
  })

  it.each([1, 2, 3])('lets him recover from landing on the top of %i ledges', (rows) => {
    const random = dice(rows)
    const recovers = () => {
      let maze = newMaze(rows, random)
      while (!maze.holes[rows - 1].includes(false)) maze = newMaze(rows, random)
      const landing = blunder(maze)
      const from = { col: nearestColumn(landing.x), level: rows }
      return playRound(landing, follow(wayFrom(maze, from), 0.25)).news
    }
    expect(rate(recovers)).toBeGreaterThan(0.85)
  })

  it('hops off a ledge for about two seconds, also where he came by parachute', () => {
    const landing = blunder(ledge, 2.6, true)
    let frames = 0
    do frames++
    while (landing.update(FRAME) !== 'bump')
    expect(frames * FRAME).toBeGreaterThan(1.7)
    expect(frames * FRAME).toBeLessThan(2.7)
  })

  it('keeps the parachute for a few seconds, at one slow speed', () => {
    const landing = underChute()
    let frames = 0
    for (; landing.chuteHolds; frames++) {
      expect(landing.speed).toBe(2.4)
      landing.update(FRAME)
    }
    expect(frames * FRAME).toBeGreaterThan(2.5)
  })

  it('does not leave him hanging after he fires under the parachute', () => {
    const landing = underChute()
    landing.press(true)
    for (let i = 0; i < 30; i++) landing.update(FRAME)
    expect(landing.speed).toBeLessThan(1.5)
    landing.press(false)
    for (let i = 0; i < 90; i++) landing.update(FRAME)
    expect(landing.speed).toBeGreaterThan(2.2)
  })

  it('stops going sideways when he lets go, and falls straight down', () => {
    const landing = new Landing(1.6, false, { ...newMaze(1), start: 0 })
    landing.press(true)
    landing.column = 2
    for (let i = 0; i < 40; i++) landing.update(FRAME)
    expect(landing.sideSpeed).toBeGreaterThan(3)
    landing.column = undefined
    for (let i = 0; i < 24; i++) landing.update(FRAME)
    const { x, height } = landing
    for (let i = 0; i < 30; i++) landing.update(FRAME)
    expect(landing.x).toBe(x)
    expect(landing.height).toBeLessThan(height)
  })

  it('does not fly off when he holds the button during a hop', () => {
    const landing = blunder(ledge, 2.6, true)
    const { height } = landing
    landing.press(true)
    for (let i = 0; i < 120; i++) landing.update(FRAME)
    expect(landing.speed).toBeGreaterThan(-1.4)
    expect(landing.height - height).toBeLessThan(4)
  })

  it('ends the round at the first bump in a dead end', () => {
    const maze: Maze = { rows: 1, holes: [[true, true, false]], doors: [[false, true]], start: 0, ring: 2, route: [] }
    const landing = new Landing(1.6, false, maze)
    landing.press(true)
    wait(landing, 'deadEnd')
    expect(landing.mode).toBe('bounce')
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
