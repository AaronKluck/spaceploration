import { expect, it } from 'vitest'
import { after, isOpen, meant, movesFrom, opensIn, standing, startOf, boardOf, type Tile } from './echoBoard'
import { deal, type Station } from './echoDeal'
import { chance, guesser, hurrier, watcher } from './echoPlayers'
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

it('lets him walk out of a gate that hides the tile behind it', () => {
  // He stands in the gate, and his finger is on the goal behind it, but also on the gate.
  expect(meant(line, 5, 6, 5)).toBe(6)
  // A finger on the top of a gate next to him means the gate.
  expect(meant(line, 4, undefined, 5)).toBe(5)
  expect(meant(line, 4, 6, 5)).toBe(5)
})

const EASY: Station[] = [
  { size: { wide: 5, tall: 3 }, tiles: 9, doors: 1, late: 4, spare: 3, straight: true, gentle: true },
  { size: { wide: 5, tall: 3 }, tiles: 11, doors: 1, late: 4, spare: 2.5, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 2.2, gentle: true },
]
const mean = (all: number[]): number => all.reduce((sum, one) => sum + one, 0) / all.length

it.each(EASY.map((rules, i) => [i + 1, rules] as const))('is easy to win and hard to guess, on easy station %i', (n, rules) => {
  const boards = Array.from({ length: 20 }, () => deal(rules))
  for (const board of boards) {
    // He can't do it without his echo.
    expect(new EchoMind({ ...board, late: [] }).shortest).toBe(Infinity)
    expect(new EchoMind(board).way(startOf(board)).length).toBeLessThanOrEqual(board.steps)
    expect(chance(board, watcher)).toBeCloseTo(1)
  }
  expect(mean(boards.map((board) => chance(board, guesser)))).toBeLessThan(0.05)
  // On the first one, he wins even before he has noticed what his echo does.
  if (n === 1) expect(mean(boards.map((board) => chance(board, hurrier)))).toBeCloseTo(1)
})
