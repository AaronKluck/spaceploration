import { describe, expect, it } from 'vitest'
import { ICE_RADAR, MELT_PROBE, type DigTwist, type Place, type Sight } from '../content/place'
import { jumpsFromEarth, places } from '../content/places'
import { around, blast, buried, emptyBoard, hit, lights, melt, reachable, strip, whoosh, type Board, type Cell } from './digBoard'
import { deal, levelAt } from './digDeal'
import { guesser, halfThinker, oneLight, thinker, winRate } from './digPlayers'
import { workOut } from './digThinking'
import { toolsFor } from './digToolRules'

const MIXES: DigTwist[][] = [[], ['tough'], ['boom'], ['gas'], ['tough', 'boom'], ['tough', 'gas'], ['boom', 'gas'], ['tough', 'boom', 'gas']]
const GAMES = 60
/** Playing many digs takes a while, more so on a busy computer. */
const SLOW = 60_000
const count = (board: Board, kind: Cell['kind']) => board.flat().filter((c) => c.kind === kind).length
/** Every place with a dig. */
const digs = Object.values(places).flatMap(({ id, puzzle }: Sight) => (puzzle?.kind === 'dig' ? [{ id, jumps: jumpsFromEarth(id), rules: puzzle }] : []))

const DIGS = MIXES.flatMap((twists) => [1, 8].map((jumps) => [twists.join(' + ') || 'plain', jumps, twists] as const))

describe.each(DIGS)('a %s dig, %i jumps from Earth', (_, jumps, twists) => {
  it('can always be won by following the lights', () => expect(winRate(twists, thinker, levelAt(jumps), GAMES)).toBe(1), SLOW)
  it('is usually lost by tapping at random', () => expect(winRate(twists, guesser, levelAt(jumps), GAMES)).toBeLessThan(0.05), SLOW)
  it('is usually lost by tapping near lights without thinking', () => expect(winRate(twists, halfThinker, levelAt(jumps), GAMES)).toBeLessThan(0.25), SLOW)

  it('is dealt fairly', () => {
    for (let i = 0; i < GAMES; i++) {
      const { dig: { board }, treasures } = deal(twists, levelAt(jumps))
      expect(buried(board)).toHaveLength(treasures)
      expect(workOut(board, treasures)).toEqual(new Set(buried(board)))
      expect(board[0].some((c) => c.treasure || c.kind !== 'plain')).toBe(false)
      expect(buried(board).some((c) => c.scanned || c.kind === 'boom' || c.kind === 'gas')).toBe(false)
      for (const c of board.flat().filter((c) => c.kind === 'gas')) expect(around(board, c).some((n) => n.kind === 'gas')).toBe(false)
    }
  }, SLOW)
})

describe('dig rules', () => {
  it('starts plain on the Moon, and adds one thing at a time', () => {
    const { moon, vesta, ceres } = places
    const twists = [moon, vesta, ceres].map(({ puzzle }: Place) => puzzle.kind === 'dig' && puzzle.twists)
    expect(twists).toEqual([undefined, ['boom'], ['tough', 'boom']])
    expect(count(deal().dig.board, 'plain')).toBe(emptyBoard().flat().length)
  })

  /** How often someone who does not combine the lights wins, over all the digs this far out. */
  const rateAt = (jumps: number) => {
    const rates = digs.filter((dig) => dig.jumps === jumps).map(({ rules }) => winRate(rules.twists ?? [], oneLight, levelAt(jumps), 300))
    return rates.reduce((a, b) => a + b) / rates.length
  }

  it('gets harder on worlds farther from Earth, for someone who does not combine the lights', () => {
    const [moon, ceres, jupiterMoons] = [1, 4, 6].map(rateAt)
    expect(moon).toBeGreaterThan(ceres + 0.05)
    expect(ceres).toBeGreaterThan(jupiterMoons)
  }, SLOW)

  it('is harder past the moons of Jupiter, even with both tools', () => {
    const farRate = (jumps: number) => {
      const rates = digs.filter((dig) => dig.jumps === 6).map(({ rules }) => winRate(rules.twists ?? [], oneLight, levelAt(jumps), 200, true))
      return rates.reduce((a, b) => a + b) / rates.length
    }
    const [jupiterMoons, saturnMoons, uranusMoon] = [rateAt(6), farRate(7), farRate(8)]
    expect(saturnMoons).toBeLessThan(jupiterMoons)
    expect(uranusMoon).toBeLessThan(saturnMoons)
  }, SLOW)

  it('has digs past the moons of Jupiter that tools do not win for someone who does not think', () => {
    for (const jumps of [7, 8]) for (const player of [guesser, halfThinker]) expect(winRate(['boom'], player, levelAt(jumps), GAMES, true)).toBeLessThan(0.05)
  }, SLOW)

  it('gives more battery after every miss, until even guessing works', () => {
    expect(winRate([], guesser, levelAt(1), GAMES, false, 15)).toBeGreaterThan(0.9)
  }, SLOW)

  it('can only be dug from the surface down', () => {
    const board = emptyBoard()
    expect(board[0].every((c) => reachable(board, c))).toBe(true)
    expect(reachable(board, board[1][3])).toBe(false)
    hit(board[0][3])
    expect(reachable(board, board[1][3])).toBe(true)
    expect(reachable(board, board[0][3])).toBe(false)
  })

  it('counts treasure on the four sides, found or not, and shows the count in every hole', () => {
    const board = emptyBoard()
    for (const c of [board[1][2], board[2][3], board[2][1]]) c.treasure = true
    expect(lights(board, board[1][3])).toBe(2)
    expect(lights(board, board[2][2])).toBe(3)
    hit(board[1][2])
    expect(lights(board, board[1][3])).toBe(2)
    hit(board[1][3])
    expect([board[1][2].scanned, board[1][3].scanned]).toEqual([false, true])
  })

  it('does not claim to know more than the lights say', () => {
    const board = emptyBoard()
    board[2][3].treasure = true
    board[1][3].scanned = true
    expect(workOut(board, 1).size).toBe(0)
    for (const c of [board[0][3], board[1][2], board[1][4]]) c.scanned = true
    expect(workOut(board, 1)).toEqual(new Set([board[2][3]]))
  })

  it('tough rock cracks, then breaks', () => {
    const cell = Object.assign(emptyBoard()[2][0], { kind: 'tough' })
    expect([hit(cell), cell.cracked, cell.open]).toEqual([false, true, false])
    expect(hit(cell)).toBe(true)
  })

  it('a boom box breaks everything around it, even tough rock and gas, but leaves other boxes to go off next', () => {
    const board = emptyBoard()
    const box = Object.assign(board[1][3], { kind: 'boom' })
    const next = Object.assign(board[1][4], { kind: 'boom' })
    board[2][3].kind = 'tough'
    board[2][2].kind = 'gas'
    const { broken, boxes } = blast(board, box)
    expect(broken).toHaveLength(8)
    expect(broken.every((c) => c.open)).toBe(true)
    expect(boxes).toEqual([next])
    expect(next.open).toBe(false)
  })

  it('gas fills up to three holes, but never covers found treasure', () => {
    const board = emptyBoard()
    board[0][2].treasure = true
    for (const c of board.flat()) c.open = true
    const filled = whoosh(board, board[1][3])
    expect(filled).toHaveLength(3)
    expect(filled).not.toContain(board[0][2])
    expect(filled.every((c) => !c.open && around(board, board[1][3]).includes(c))).toBe(true)
  })
})

describe('dig tools', () => {
  it('shows him only the ones he earned, and the robot only where the ground is ice', () => {
    const both = [ICE_RADAR, MELT_PROBE]
    const { moon, europa } = Object.fromEntries(digs.map(({ id, rules }) => [id, rules]))
    expect(toolsFor(moon, both)).toEqual(['radar'])
    expect(toolsFor(europa, both)).toEqual(['radar', 'robot'])
    expect(toolsFor(europa, [])).toEqual([])
    expect(digs.filter(({ rules }) => rules.icy).map(({ id }) => id)).toEqual(['europa', 'ganymede', 'callisto', 'titan', 'enceladus', 'mimas', 'hyperion', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton'])
  })

  it('always gets a whole strip, even at the edge', () => {
    const cols = (middle: number) => [...new Set(strip(emptyBoard(), middle, 3).map((c) => c.col))]
    expect([cols(0), cols(4), cols(7)]).toEqual([[0, 1, 2], [3, 4, 5], [5, 6, 7]])
    expect(strip(emptyBoard(), 2, 1).map((c) => [c.row, c.col])).toEqual([[0, 2], [1, 2], [2, 2], [3, 2]])
  })

  it('counts what the radar saw as known', () => {
    const board = emptyBoard()
    board[2][3].treasure = true
    for (const c of strip(board, 3, 1)) c.looked = true
    expect(workOut(board, 1)).toEqual(new Set([board[2][3]]))
    expect(board[2][3].open).toBe(false)
  })

  it('uses what the radar did not see as a clue, too', () => {
    const board = emptyBoard()
    board[2][3].treasure = true
    board[2][2].scanned = true
    for (const c of strip(board, 1, 3).filter((c) => c.col < 3)) c.looked = true
    expect(workOut(board, 1)).toEqual(new Set([board[2][3]]))
  })

  it('melts tough rock and gas at once', () => {
    const board = emptyBoard()
    const cells = [Object.assign(board[0][0], { kind: 'tough' }), Object.assign(board[1][0], { kind: 'gas' })]
    cells.forEach(melt)
    expect(cells.every((c) => c.open && c.scanned)).toBe(true)
  })
})
