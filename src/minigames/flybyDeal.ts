import type { Flyby } from '../content/place'
import { aimAt, apart, distance, HALF_PICTURE, isTooClose, MOONS, moonAt, probeAt, troubleWith, type Board, type MoonName, type Wish } from './flybyBoard'
import type { Plan } from './flybyPlan'
import { luckOfHurrying, optionsOf, solutions } from './flybyThinking'

export interface Deal {
  board: Board
  /** A plan that works, for when he needs help. */
  answer: Plan
}

const TRIES = 12_000
/** How many places to try for one moon. */
const SPOTS = 40
/** With more ways to win than this, it is not worth counting them all. */
const PLENTY = 60
/** How much slower or faster the camera may turn than the level says, in degrees. He sees it, so it does not have to be the same every time. */
const NUDGES = [0, 3, -3, 6, -6, 9, -9, 12, -12]
/** In degrees. Any closer than this, and he could not tell what the camera can do. */
const HAIR = 3.5
/** Chances are added up from fractions, so they can be off by this much. */
const TINY = 1e-9

/** Moons in random places, but only if there are enough ways to get every picture. Rushing usually does not find one, except for beginners. */
export function deal(flyby: Flyby, random = Math.random): Deal {
  let best: { board: Board; off: number } | undefined
  for (let i = 0; i < TRIES && !(best && best.off < TINY); i++) {
    const board = withFairTurn(shuffle(flyby, random))
    if (!board || solutions(board, flyby.ways).length < flyby.ways) continue
    const off = missesBy(flyby, luckOfHurrying(board))
    if (!best || off < best.off) best = { board, off }
  }
  if (!best) throw new Error('No way to get every picture')
  // The first plan found takes a picture at every stop where it can, as a beginner does. So its first picture never gets in his way.
  return { board: best.board, answer: pick(solutions(best.board, flyby.gentle ? 1 : PLENTY), random) }
}

/** How far the luck of someone in a hurry is from what this flight asks for. */
const missesBy = ({ gentle, luck = 1 }: Flyby, found: number): number => (gentle ? 1 - found : Math.max(0, found - luck))

/** Puts one moon after another in a random place, Charon first, because it can hide the others. Gives up if there is no room left. */
function shuffle({ stops, turn, film, wishes }: Flyby, random: () => number): Board | undefined {
  const board: Board = { start: { charon: 0, styx: 0, nix: 0, kerberos: 0, hydra: 0 }, stops, turn, film, wishes }
  return MOONS.every((moon) => findSpot(board, moon, random)) ? board : undefined
}

/** Tries random places for one moon until one is fine. */
function findSpot(board: Board, moon: MoonName, random: () => number): boolean {
  const mayShare = board.film < board.wishes.length
  for (let i = 0; i < SPOTS; i++) {
    board.start[moon] = random() * 360
    if (isClear(board, moon) && (mayShare || isAlone(board, moon))) return true
  }
  return false
}

const pick = <T>(list: T[], random: () => number): T => list[Math.floor(random() * list.length)]
const stopsOf = ({ stops }: Board): number[] => Array.from({ length: stops }, (_, i) => i)

/** He can see for himself what works. Nothing depends on a hair, and no moon bumps into the probe. */
const isClear = (board: Board, moon: MoonName): boolean =>
  stopsOf(board).every((stop) => !isTooClose(board, moon, stop) && (moon !== 'charon' || !isTooClose(board, 'heart', stop)) && !bumps(board, moon, stop))

/**
 * With enough film for one picture each, two of them are never close enough for one picture. Otherwise he would need a trick
 * that nobody told him about. Only looks at the moons that have their place already.
 */
function isAlone(board: Board, moon: MoonName): boolean {
  const placed: Wish[] = ['heart', ...MOONS.slice(0, MOONS.indexOf(moon))]
  const others = board.wishes.includes(moon) ? placed.filter((wish) => board.wishes.includes(wish)) : []
  const together = (other: Wish, stop: number) => isNear(board, moon, other, stop) && !troubleWith(board, moon, stop) && !troubleWith(board, other, stop)
  return stopsOf(board).every((stop) => !others.some((other) => together(other, stop)))
}

const isNear = (board: Board, a: Wish, b: Wish, stop: number): boolean => apart(aimAt(board, a, stop), aimAt(board, b, stop)) < HALF_PICTURE + HAIR

const bumps = (board: Board, moon: MoonName, stop: number): boolean =>
  distance(moonAt(board, moon, stop), probeAt(board, stop)) < 0.95 || distance(moonAt(board, moon, stop + 0.5), probeAt(board, stop + 0.5)) < 0.7

/** Everything he wants can be seen from somewhere. A quick check that saves a lot of work, because it usually is not so. */
function hasEverything(board: Board): boolean {
  const seen = new Set(optionsOf(board).flatMap((options) => options.map(({ aimed }) => aimed)))
  return seen.size === board.wishes.length
}

/** Finds a speed for the camera at which it never only just makes it to a picture, or only just misses. */
function withFairTurn(board?: Board): Board | undefined {
  if (!board || !hasEverything(board)) return undefined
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
