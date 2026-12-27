/** Pretend players, for testing that finding a hidden world needs thought. */
import type { StarMap } from '../content/place'
import { pencilLine, TugRound } from './tugRound'
import { along, angleTo, between, far, lineOf, MAP, meet, onMap, right, type Ice, type Line, type Point } from './tugSky'

type Random = () => number
/** Drops his probes first, if he has any, and then says where to look, one try after another. */
type Player = (round: TugRound, random: Random) => Point[]

/** A child's line is off by up to this much, but mostly by less. */
const CROOKED = (20 * Math.PI) / 180

const anywhere = (random: Random): Point => ({ x: (random() * 2 - 1) * MAP.x, y: (random() * 2 - 1) * MAP.y })
const three = (pick: () => Point): Point[] => [pick(), pick(), pick()]
const any = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]

/** Every place where two of these lines meet on the map. */
const crossings = (lines: Line[]): Point[] =>
  lines.flatMap((a, i) => lines.slice(i + 1).flatMap((b) => meet(a, b) ?? [])).filter((p) => onMap(p))

const shaky = (ice: Ice, wobble: number, random: Random): Line => {
  const line = lineOf(ice)
  return { ...line, angle: line.angle + (random() * 2 - 1) * wobble }
}

/** Every spot worth thinking about, on a grid. */
const SPOTS: Point[] = Array.from({ length: 23 * 13 }, (_, i) => ({ x: -5.5 + (i % 23) * 0.5, y: -3 + Math.floor(i / 23) * 0.5 }))
const DROPS = SPOTS.filter((_, i) => i % 5 === 0)

/** Drops the last probes where they tell the most: away from the big planet, and off to the side of the line he has. */
function dropWell(round: TugRound): void {
  const { sky } = round
  const { planet } = sky
  while (round.probes) {
    const tonight = sky.ice.filter((b) => !b.before)
    const good = right(tonight)
    if (good.length > 1) return
    /** Places where the hidden world could still be. */
    const could = SPOTS.filter((p) =>
      tonight.every((b) => (b.by === 'planet' ? far(b.home, p) >= far(b.home, planet!) : between(angleTo(b.home, p), lineOf(b).angle) < 0.12 && (!planet || far(b.home, p) < far(b.home, planet)))),
    )
    const helps = (at: Point) =>
      could.filter((p) => {
        const across = good[0] && between(angleTo(at, p), angleTo(good[0].home, p))
        return (!planet || far(at, p) < far(at, planet)) && (across === undefined || (across > 0.5 && across < 2.6))
      }).length
    const free = DROPS.filter((at) => sky.ice.every((b) => far(b.home, at) > 1))
    round.drop(free.map((at) => ({ at, worth: helps(at) })).sort((a, b) => b.worth - a.worth)[0].at)
  }
}

/** Where these lines cross, on average. */
function middleOf(lines: Line[]): Point | undefined {
  const spots = lines.flatMap((a, i) => lines.slice(i + 1).flatMap((b) => meet(a, b) ?? []))
  if (!spots.length) return undefined
  return { x: spots.reduce((sum, p) => sum + p.x, 0) / spots.length, y: spots.reduce((sum, p) => sum + p.y, 0) / spots.length }
}

/** Leaves out what the big planet did, finds each night's world, and thinks about where it goes next. The hand is off by up to this many degrees. */
export const detective =
  (degrees = 0): Player =>
  (round, random) => {
    dropWell(round)
    const good = right(round.sky.ice)
    const wobble = (degrees * Math.PI) / 180
    const find = (before: boolean) => middleOf(good.filter((b) => !!b.before === before).map((b) => shaky(b, wobble, random)))
    return three(() => {
      const now = find(false)
      if (!round.sky.path || !now) return now ?? anywhere(random)
      const last = find(true)
      return last ? step(last, now, round.map.ahead ?? 1) : anywhere(random)
    })
  }

const step = (last: Point, now: Point, nights: number): Point => ({ x: now.x + (now.x - last.x) * nights, y: now.y + (now.y - last.y) * nights })

/** Solves tonight, but forgets that the world moves on. Without two nights, he plays perfectly. */
export const forgetsNights: Player = (round, random) => {
  dropWell(round)
  const now = middleOf(right(round.sky.ice).filter((b) => !b.before).map(lineOf))
  return three(() => now ?? anywhere(random))
}

/** Knows that it moves, but not that he has to wait longer when it is cloudy. */
export const forgetsClouds: Player = (round, random) => {
  dropWell(round)
  const good = right(round.sky.ice)
  const [last, now] = [middleOf(good.filter((b) => b.before).map(lineOf)), middleOf(good.filter((b) => !b.before).map(lineOf))]
  return three(() => (now ? (last ? step(last, now, 1) : now) : anywhere(random)))
}

const dropAnywhere = (round: TugRound, random: Random): void => {
  while (round.probes) round.drop(anywhere(random))
}

/** Taps the map anywhere. */
export const guesser: Player = (round, random) => {
  dropAnywhere(round, random)
  return three(() => anywhere(random))
}

/** Follows the line of just one ball, and looks along it. */
export const followsOne: Player = (round, random) => {
  dropAnywhere(round, random)
  const line = lineOf(any(round.sky.ice, random))
  const long = [...Array(40).keys()].map((i) => along(line, 2 + i * 0.25)).filter((p) => onMap(p))
  return three(() => (long.length ? any(long, random) : anywhere(random)))
}

/** Drops his probes anywhere and draws every line. Then he looks at any places where two of them meet, without thinking about what tugged them. */
export const crossesAll: Player = (round, random) => {
  dropAnywhere(round, random)
  const spots = crossings(round.sky.ice.map(lineOf)).sort(() => random() - 0.5)
  return [0, 1, 2].map((i) => spots[i] ?? anywhere(random))
}

/** Draws one crooked line after another, in any order, and looks as soon as two of them meet. He does not know what the big planet tugged. */
export const beginner =
  (helps: boolean): Player =>
  (round, random) => {
    dropAnywhere(round, random)
    const { ice, planet } = round.sky
    const wobble = () => (random() + random() - 1) * CROOKED
    const lines = [...ice].sort(() => random() - 0.5).map((ball) => pencilLine(ball, lineOf(ball).angle + wobble(), planet, helps))
    const spots = lines.flatMap((line, i) => lines.slice(0, i).flatMap((other) => meet(line, other) ?? [])).filter((p) => onMap(p))
    return [0, 1, 2].map((i) => spots[i] ?? anywhere(random))
  }

/** Looks right next to the ice. */
export const looksAtIce: Player = (round, random) => {
  dropAnywhere(round, random)
  return three(() => any(round.sky.ice, random).now)
}

/** Looks in the middle of all the ice. */
export const looksBetween: Player = (round, random) => {
  dropAnywhere(round, random)
  const { ice } = round.sky
  const middle = { x: 0, y: 0 }
  for (const { now } of ice) {
    middle.x += now.x / ice.length
    middle.y += now.y / ice.length
  }
  return three(() => ({ x: middle.x + random() - 0.5, y: middle.y + random() - 0.5 }))
}

/** How often a player finds everything in a whole run without losing a map. From 0 to 1. */
export function winRate(player: Player, maps: StarMap[], random: Random, runs = 1000): number {
  let won = 0
  for (let i = 0; i < runs; i++) if (wins(player, new TugRound(maps, 0, random), random)) won++
  return won / runs
}

function wins(player: Player, round: TugRound, random: Random): boolean {
  for (;;) {
    if (!player(round, random).slice(0, round.allLooks).some((at) => round.look(at) === 'found')) return false
    if (!round.next()) return true
  }
}
