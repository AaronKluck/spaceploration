import type { Flyby } from '../content/place'
import { apart, distance, isTooClose, MOONS, moonAt, probeAt, type Board, type MoonName } from './flybyBoard'
import type { Plan } from './flybyPlan'
import { luckOfHurrying, optionsOf, solutions } from './flybyThinking'

export interface Deal {
  board: Board
  /** A plan that works, for when he needs help. */
  answer: Plan
}

const TRIES = 12_000
/** With more ways to win than this, it is not worth counting them all. */
const PLENTY = 60

/** Moons in random places, but only if there are enough ways to get every picture, and rushing usually does not find it. */
export function deal(flyby: Flyby, random = Math.random): Deal {
  let best: { board: Board; luck: number } | undefined
  for (let i = 0; i < TRIES && !(best && best.luck <= flyby.luck); i++) {
    const board = withFairTurn(shuffle(flyby, random))
    if (!board || solutions(board, flyby.ways).length < flyby.ways) continue
    const luck = luckOfHurrying(board)
    if (!best || luck < best.luck) best = { board, luck }
  }
  if (!best) throw new Error('No way to get every picture')
  return { board: best.board, answer: pick(solutions(best.board, PLENTY), random) }
}

/** Charon comes first, because it can hide the others. */
function shuffle({ stops, turn, film, wishes }: Flyby, random: () => number): Board {
  const board: Board = { start: { charon: 0, styx: 0, nix: 0, kerberos: 0, hydra: 0 }, stops, turn, film, wishes }
  for (const moon of MOONS) {
    do board.start[moon] = random() * 360
    while (!isClear(board, moon))
  }
  return board
}

const pick = <T>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)]
const stopsOf = ({ stops }: Board): number[] => Array.from({ length: stops }, (_, i) => i)

/** He can see for himself what works. Nothing depends on a hair, and no moon bumps into the probe. */
const isClear = (board: Board, moon: MoonName): boolean =>
  stopsOf(board).every((stop) => !isTooClose(board, moon, stop) && (moon !== 'charon' || !isTooClose(board, 'heart', stop)) && !bumps(board, moon, stop))

const bumps = (board: Board, moon: MoonName, stop: number): boolean =>
  distance(moonAt(board, moon, stop), probeAt(board, stop)) < 0.95 || distance(moonAt(board, moon, stop + 0.5), probeAt(board, stop + 0.5)) < 0.7

/** How much slower or faster the camera may turn than the level says, in degrees. He sees it, so it does not have to be the same every time. */
const NUDGES = [0, 3, -3, 6, -6, 9, -9, 12, -12]
/** In degrees. Any closer than this, and he could not tell if the camera makes it. */
const HAIR = 3.5

/** Everything he wants can be seen from somewhere. A quick check that saves a lot of work, because it usually is not so. */
function hasEverything(board: Board): boolean {
  const seen = new Set(optionsOf(board).flatMap((options) => options.map(({ aimed }) => aimed)))
  return seen.size === board.wishes.length
}

/** Finds a speed for the camera at which it never only just makes it to a picture, or only just misses. */
function withFairTurn(board: Board): Board | undefined {
  if (!hasEverything(board)) return undefined
  if (board.turn >= 180) return board
  const turns = turnsBetween(board)
  const nudge = NUDGES.find((by) => turns.every(({ apart, stops }) => Math.abs(apart - (board.turn + by) * stops) > HAIR))
  return nudge === undefined ? undefined : { ...board, turn: board.turn + nudge }
}

/** For every two pictures he could take: how far apart they are, and how many stops there are to get from one to the other. */
function turnsBetween(board: Board): { apart: number; stops: number }[] {
  const aims = optionsOf(board).flatMap((options, stop) => options.map(({ aim }) => ({ aim, stop })))
  return aims.flatMap((a) => aims.filter((b) => b.stop > a.stop && b.stop - a.stop < 4).map((b) => ({ apart: apart(a.aim, b.aim), stops: b.stop - a.stop })))
}
