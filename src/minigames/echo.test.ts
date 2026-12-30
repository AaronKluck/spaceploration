import { expect, it } from 'vitest'
import { after, isOpen, meant, movesFrom, opensIn, standing, startOf, boardOf, type Board, type Tile } from './echoBoard'
import { isOpenedAlone } from './echoDeal'
import { ECHO_LEVELS } from './echoLevels'
import { chance, guesser, hurrier, thinker, tricky, watcher } from './echoPlayers'
import { lateFor, pack, unpack } from './echoShelf'
import { ECHO_STATIONS } from './echoStations'
import { EchoMind } from './echoThinking'

/** A way from left to right: start, plate, two tiles, gate, goal. His echo is three steps behind. */
const KINDS: Tile['kind'][] = ['floor', 'plate', 'floor', 'floor', 'floor', 'door', 'goal']
const line = boardOf(KINDS.map((kind, x) => ({ x, y: 0, kind, color: kind === 'plate' || kind === 'door' ? 0 : undefined })), 0, [3], 12)

it('opens the gate when his echo gets to the plate', () => {
  let trail = startOf(line)
  for (const to of [1, 2, 3, 4]) trail = after(trail, to)
  expect(standing(line, trail)).toEqual([4, 1])
  expect(isOpen(line, standing(line, trail), 5)).toBe(true)
  expect(movesFrom(line, trail)).toContain(5)
  // One step later the echo has moved on.
  expect(movesFrom(line, after(trail, 4))).not.toContain(5)
})

it('knows how many steps it takes until an echo opens a gate', () => {
  const pressed = after(after(startOf(line), 1), 2)
  expect(opensIn(line, pressed, 5)).toBe(2)
  expect(opensIn(line, startOf(line), 5)).toBeUndefined()
})

it('counts down at a gate with two buttons while he waits on the one beside it', () => {
  const board = unpack('9 SaaAG', [3])
  let trail = startOf(board)
  for (const to of [1, 2]) trail = after(trail, to)
  expect(opensIn(board, trail, 3)).toBeUndefined()
  expect(opensIn(board, trail, 3, 2)).toBe(2)
  expect(opensIn(board, after(after(trail, 2), 2), 3, 2)).toBe(0)
})

it('lets him walk out of a gate that hides the tile behind it', () => {
  // He stands in the gate, and his finger is on the goal behind it, but also on the gate.
  expect(meant(line, 5, 6, 5)).toBe(6)
  // A finger on the top of a gate next to him means the gate.
  expect(meant(line, 4, undefined, 5)).toBe(5)
  expect(meant(line, 4, 6, 5)).toBe(5)
})

it('takes one step towards a tile that is farther away in a straight line', () => {
  // The start is in the corner. There is a hole in the row at the bottom.
  const board = unpack('9 S..G|.aA.|. ..', [3])
  const at = (x: number, y: number): number => board.tiles.findIndex((one) => one.x === x && one.y === y)
  expect(meant(board, at(0, 0), at(3, 0), undefined)).toBe(at(1, 0))
  expect(meant(board, at(0, 0), at(0, 2), undefined)).toBe(at(0, 1))
  expect(meant(board, at(3, 2), at(3, 0), undefined)).toBe(at(3, 1))
  // Not straight ahead, or there is no tile next to him that way.
  expect(meant(board, at(0, 0), at(1, 1), undefined)).toBeUndefined()
  expect(meant(board, at(0, 2), at(2, 2), undefined)).toBeUndefined()
  // A gate in another row hides the tile he means.
  expect(meant(board, at(0, 0), at(2, 0), at(2, 1))).toBe(at(1, 0))
  // Himself is no way to go.
  expect(meant(board, at(0, 0), at(0, 0), undefined)).toBeUndefined()
})

const places = ECHO_LEVELS.flatMap((all, star) => all.map((rules, place) => ({ star, place, rules, name: `${star + 1} star, station ${place + 1}` })))
const boardsOf = (star: number, place: number): Board[] => ECHO_STATIONS[star][place].map((text) => unpack(text, lateFor(ECHO_LEVELS[star][place])))
const mean = (all: number[]): number => all.reduce((sum, one) => sum + one, 0) / all.length

it('has three, five and seven stations, and enough different ones for each', () => {
  expect(ECHO_STATIONS.map((all) => all.length)).toEqual([3, 5, 7])
  for (const all of ECHO_STATIONS.flat()) expect(new Set(all).size).toBeGreaterThanOrEqual(8)
})

it('has two colors of gates on every station with three stars, also on the one he goes back to', () => {
  for (const [place] of ECHO_LEVELS[2].entries()) for (const { tiles } of boardsOf(2, place)) expect(tiles.filter(({ kind }) => kind === 'door')).toHaveLength(2)
})

it('notices a button right beside its gate, unless the gate needs two', () => {
  const beside = (rows: string): boolean => {
    const board = unpack(`9 ${rows}`, [4])
    return isOpenedAlone(board, board.tiles.findIndex(({ kind }) => kind === 'door'))
  }
  expect(beside('SaAG')).toBe(true)
  expect(beside('Sa.AG')).toBe(false)
  expect(beside('aSaAG')).toBe(false)
})

it('reads a station the way it was written, also in a mirror', () => {
  const [text] = ECHO_STATIONS[1][0]
  expect(pack(unpack(text, [4]))).toBe(text)
  for (const turn of [1, 2, 3]) {
    const mirrored = unpack(text, [4], turn)
    expect(pack(mirrored)).not.toBe(text)
    expect(new EchoMind(mirrored).shortest).toBe(new EchoMind(unpack(text, [4])).shortest)
  }
})

it.each(places)('can be won, but not without the echo: $name', ({ star, place }) => {
  for (const board of boardsOf(star, place)) {
    expect(new EchoMind({ ...board, late: [] }).shortest).toBe(Infinity)
    expect(new EchoMind(board).shortest).toBeLessThanOrEqual(board.steps)
  }
})

// With a second echo there is a lot to work out, so this one gets more time.
it.each(places)('is hardly ever won by guessing: $name', { timeout: 30_000 }, ({ star, place }) => {
  expect(mean(boardsOf(star, place).map((board) => chance(board, guesser)))).toBeLessThan(0.03)
})

it.each(places.filter(({ rules }) => rules.gentle))('is always won by somebody who only looks at the next gate: $name', ({ star, place }) => {
  for (const board of boardsOf(star, place)) expect(chance(board, watcher)).toBeCloseTo(1)
})

it.each(places)('never has a button beside the gate that it opens alone: $name', ({ star, place }) => {
  for (const board of boardsOf(star, place)) expect(board.tiles.some(({ kind }, i) => kind === 'door' && isOpenedAlone(board, i))).toBe(false)
})

it.each(places.filter(({ rules }) => !rules.byItself))('is seldom won by somebody who has not noticed his echo: $name', ({ star, place }) => {
  for (const board of boardsOf(star, place)) expect(chance(board, hurrier)).toBeLessThanOrEqual(0.1)
})

it('is won by everybody on the very first station, even before he has noticed his echo', () => {
  for (const board of boardsOf(0, 0)) expect(chance(board, hurrier)).toBeCloseTo(1)
})

it.each(places.filter(({ rules }) => rules.think))('takes some planning: $name', ({ star, place, rules }) => {
  const boards = boardsOf(star, place)
  for (const board of boards) expect(chance(board, watcher)).toBeLessThanOrEqual(rules.luck!)
  // Checking some of them is enough, because this one thinks for a long time.
  for (const board of boards.slice(0, 4)) expect(chance(board, thinker(rules.think!))).toBeLessThan(0.35)
})

it.each(places.filter(({ rules }) => rules.trick))('is won with the trick that the ship tells him: $name', ({ star, place }) => {
  for (const board of boardsOf(star, place)) expect(chance(board, tricky)).toBeGreaterThanOrEqual(0.9)
})

it('takes more than the trick with three stars', () => {
  const run = ECHO_LEVELS[2].map((_, place) => mean(boardsOf(2, place).map((board) => chance(board, tricky))))
  expect(run.reduce((all, one) => all * (1 - (1 - one) ** 3), 1)).toBeLessThan(0.01)
})
