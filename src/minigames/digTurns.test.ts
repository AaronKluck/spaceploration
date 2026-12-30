import { describe, expect, it } from 'vitest'
import type { DigTwist, SideDig, Sight } from '../content/place'
import { jumpsFromEarth, places, type PlaceId } from '../content/places'
import { stops, type Stop } from '../content/stops'
import { buried, emptyBoard, hit, lights, OOZE_HOLDS, reachable, type Board } from './digBoard'
import { deal, levelAt } from './digDeal'
import { follow, guesser, halfThinker, oneLight, straight, winRate } from './digPlayers'
import { workOut } from './digThinking'
import { BEAT, endTurn, isSwallowed, relight, strike, tap, type Dig } from './digTurns'

/** Playing many digs takes a while, more so on a busy computer. */
const SLOW = 60_000
const GAMES = 25

const nearSun = Object.values(places).flatMap(({ id, dig }: Sight) => (dig ? [[id, dig, dig.level ?? levelAt(jumpsFromEarth(id as PlaceId))] as const] : []))
const farAway = Object.values(stops).flatMap(({ id, imagined: { dig } }: Stop) => (dig ? [[id, dig, dig.level] as const] : []))
const digs = [...nearSun, ...farAway].map(([id, dig, level]) => ({ id, twists: dig.twists ?? [], level }))

const digOf = (board: Board, ...twists: DigTwist[]): Dig => ({ board, twists, taps: 0, lava: 0, tide: 6 })
const ids = (board: Board, row: number) => board[row].map((c) => c.id)

it('gives a dig to every place with ground, and to no other', () => {
  const isDiggable = ({ puzzle, dig }: Sight) => puzzle?.kind === 'dig' || !!dig
  const withGround = Object.values(places as Record<string, Sight>).filter((place) => 'world' in place || place.id === 'ruins')
  expect(withGround.filter((place) => !isDiggable(place)).map(({ id }) => id)).toEqual([])
  expect(['jupiter', 'saturn', 'uranus', 'neptune'].filter((id) => isDiggable(places[id as PlaceId]))).toEqual([])
})

it('has digs at other stars only where people found a planet that is most likely rock', () => {
  expect(farAway.map(([id]) => id)).toEqual(['alphaCentauri', 'trappist1', 'cancri'])
})

it('has a source for what he hears at the end', () => {
  const all = [...nearSun, ...farAway].map(([, dig]): SideDig => dig)
  expect(all.filter(({ source, steps }) => !source.startsWith('https://') || !steps.length)).toEqual([])
})

describe.each(digs)('the dig at $id', ({ twists, level }) => {
  it('always has a way to win, with battery to spare', () => {
    for (let i = 0; i < GAMES; i++) expect(follow(deal(twists, level))).toBeGreaterThanOrEqual(level.spare)
  }, SLOW)

  // In the dark, he only sees enough step by step. There, the way to win is made from nothing but what he can see.
  it.skipIf(twists.includes('dark'))('can be worked out from the lights', () => {
    for (let i = 0; i < GAMES; i++) {
      const { dig, treasures } = deal(twists, level)
      expect(buried(dig.board)).toHaveLength(treasures)
      expect(workOut(dig.board, treasures)).toEqual(new Set(buried(dig.board)))
    }
  }, SLOW)

  it('is nearly always lost without thinking', () => {
    for (const player of [guesser, halfThinker]) expect(winRate(twists, player, level, GAMES)).toBeLessThan(0.2)
  }, SLOW)

  it('is often lost by someone who reads only one light at a time', () => expect(winRate(twists, oneLight, level, GAMES)).toBeLessThan(0.75), SLOW)
})

it.each(['alphaCentauri', 'cancri'])('is nearly always lost at %s by someone who digs as if the ground never changed', (id) => {
  const { twists, level } = digs.find((dig) => dig.id === id)!
  expect(winRate(twists, straight, level, GAMES)).toBeLessThan(0.4)
}, SLOW)

describe('ground that changes', () => {
  it('sand falls to the bottom of a hole, and onto found treasure', () => {
    const board = emptyBoard()
    board[0][2].kind = board[0][5].kind = 'sand'
    board[2][5].treasure = true
    for (const c of [board[1][2], board[2][2], board[1][5], board[2][5]]) hit(c)
    const { fell } = endTurn(digOf(board, 'sand'))
    expect(fell).toHaveLength(2)
    expect([board[2][2].kind, board[1][5].kind]).toEqual(['sand', 'sand'])
    expect([board[0][2].open, board[2][2].open, board[2][5].open]).toEqual([true, false, true])
    for (const c of board.flat()) expect(board[c.row][c.col]).toBe(c)
  })

  it('soft ice closes its holes after a few taps, but never over treasure', () => {
    const board = emptyBoard()
    for (const c of board[1]) c.kind = 'ooze'
    board[1][4].treasure = true
    for (const c of [board[1][3], board[1][4]]) hit(c)
    const dig = digOf(board, 'ooze')
    for (let i = 1; i < OOZE_HOLDS; i++) expect(endTurn(dig).closed).toEqual([])
    expect(endTurn(dig).closed).toEqual([board[1][3]])
    expect([board[1][3].open, board[1][4].open]).toEqual([false, true])
  })

  it('it is dark far from the holes', () => {
    const board = emptyBoard()
    const dig = digOf(board, 'dark')
    relight(dig)
    expect(board.map((row) => row.some((c) => c.dim))).toEqual([false, false, true, true])
    tap(dig, board[0][3])
    expect([board[2][3].dim, board[2][4].dim, board[3][3].dim]).toEqual([false, true, true])
  })

  it('does not count on lights that are in the dark', () => {
    const board = emptyBoard()
    board[3][3].treasure = true
    for (const c of [board[2][3], board[3][2], board[2][2], board[2][4], board[3][4]]) c.scanned = true
    relight(digOf(board, 'dark'))
    expect(workOut(board, 1).size).toBe(0)
  })

  it('one gate opens the other', () => {
    const board = emptyBoard()
    board[1][0].kind = board[3][7].kind = 'gate'
    expect(strike(board, board[1][0])).toHaveLength(2)
    expect(reachable(board, board[3][6])).toBe(true)
  })

  it('little animals dig to the edge, and wake each other up', () => {
    const board = emptyBoard()
    Object.assign(board[1][2], { kind: 'burrow', way: 1 })
    Object.assign(board[1][5], { kind: 'burrow', way: 0 })
    const opened = strike(board, board[1][2])
    expect(opened).toHaveLength(6 + 2)
    expect([board[1][7].open, board[3][5].open, board[1][1].open]).toEqual([true, true, false])
  })

  it('two layers slide on every third tap, one each way, and the lights keep up', () => {
    const board = emptyBoard()
    const [right, left] = [ids(board, 1), ids(board, 2)]
    board[1][7].treasure = true
    const dig = digOf(board, 'slide')
    for (let i = 1; i < BEAT; i++) expect(endTurn(dig).slid).toBe(false)
    expect(lights(board, board[0][0])).toBe(0)
    expect(endTurn(dig).slid).toBe(true)
    expect(ids(board, 1)).toEqual([right[7], ...right.slice(0, 7)])
    expect(ids(board, 2)).toEqual([...left.slice(1), left[0]])
    expect(lights(board, board[0][0])).toBe(1)
    for (const c of board.flat()) expect(board[c.row][c.col]).toBe(c)
  })

  it('lava swallows one layer after the other, and what is still in it is lost', () => {
    const board = emptyBoard()
    board[3][1].treasure = board[2][1].treasure = true
    board[3][1].open = true
    const dig = digOf(board, 'lava')
    for (let i = 1; i < dig.tide; i++) expect(endTurn(dig).sank).toEqual([])
    expect(endTurn(dig).sank).toEqual(board[3])
    expect([isSwallowed(board), reachable(board, board[2][1])]).toEqual([false, false])
    for (let i = 0; i < dig.tide; i++) endTurn(dig)
    expect(isSwallowed(board)).toBe(true)
  })
})
