/** Makes star maps that can be solved by thinking, and not by luck. */
import type { StarMap } from '../content/place'
import { angleTo, between, beside, far, lineOf, MAP, meet, onMap, right, tug, type Ice, type Point, type Sky } from './tugSky'

type Random = () => number

/** Everything stays this far from the edge of the map. */
const EDGE = 0.75
/** The telescope stands in this corner. */
export const TELESCOPE: Point = { x: -MAP.x + 0.2, y: -MAP.y + 0.2 }
const TELESCOPE_ROOM = 2.2
/** Closer than this, he would find the hidden world by looking next to the ice. */
const LEAST_AWAY = 3
/** With two nights on one map there is less room. */
const LEAST_AWAY_MOVING = 2.2
/** The lines cross clearly: never almost side by side, and never almost head-on. */
const CROSSING = { least: 0.75, most: 2.4 }
/** Wrong places are this far from the hidden world, so that they are really wrong. */
const WRONG = 1.9
/** How far a hidden world moves in one night. Looking where it is tonight must be a clear miss. */
const STEP = { least: 1.95, most: 2.7 }

/** At least this much of the map is closer to the hidden world than to the big planet, so there is room for good probes. */
const LEAST_REACH = 0.5

export function dealSky(map: StarMap, random: Random = Math.random): Sky {
  for (;;) {
    const sky = tryDeal(map, random)
    if (sky) return sky
  }
}

function tryDeal({ tugs, seen, probes, before = 0, ahead = 1 }: StarMap, random: Random): Sky | undefined {
  const spot = (): Point => ({ x: (random() * 2 - 1) * (MAP.x - EDGE), y: (random() * 2 - 1) * (MAP.y - EDGE) })
  const first = spot()
  const path = before ? walk(first, ahead, random) : undefined
  const hidden = path?.end ?? first
  const tonight = path?.now ?? hidden
  const planet = seen === undefined ? undefined : spot()
  const middle = Math.hypot(hidden.x, hidden.y * 1.5)
  if (nearTelescope(hidden) || !onMap(hidden, EDGE) || middle < 1.6) return undefined
  if (planet && (nearTelescope(planet) || [hidden, tonight, path?.before].some((p) => p && far(planet, p) < 4))) return undefined

  const ice: Ice[] = []
  const least = path ? LEAST_AWAY_MOVING : LEAST_AWAY
  const add = (count: number, by: Ice['by'], world: Point, night: Partial<Ice>): boolean => {
    for (let tries = 0; tries < 40 && count > 0; tries++) {
      const ball: Ice = { ...tug(spot(), world, planet), ...night }
      if (ball.by !== by || !fits(ball, ice, world, least, planet)) continue
      ice.push(ball)
      count--
    }
    return count === 0
  }
  if (!add(tugs, 'hidden', tonight, {}) || !add(before, 'hidden', path?.before ?? hidden, { before: true }) || !add(seen ?? 0, 'planet', tonight, {})) return undefined
  // In no special order, or the first ones would always be the right ones.
  ice.sort((a, b) => a.home.x - b.home.x)
  const sky: Sky = { ice, hidden, planet, path: path && { before: path.before, now: path.now } }
  return isFair(sky, !!probes) ? sky : undefined
}

/** The same step every night, in a straight line. */
function walk(before: Point, ahead: number, random: Random): { before: Point; now: Point; end: Point } {
  const angle = random() * Math.PI * 2
  // A long wait needs shorter steps, or it would leave the map.
  const step = STEP.least + random() * (ahead > 1 ? 0.2 : STEP.most - STEP.least)
  const after = (nights: number) => ({ x: before.x + Math.cos(angle) * step * nights, y: before.y + Math.sin(angle) * step * nights })
  return { before, now: after(1), end: after(1 + ahead) }
}

/** How much of the map is closer to the hidden world than to the big planet, from 0 to 1. */
function reach(hidden: Point, planet: Point): number {
  let close = 0
  for (let x = -5.5; x <= 5.5; x++) for (let y = -3; y <= 3; y++) if (far({ x, y }, hidden) < far({ x, y }, planet)) close++
  return close / (12 * 7)
}

const nearTelescope = (at: Point): boolean => far(at, TELESCOPE) < TELESCOPE_ROOM

function fits(ball: Ice, others: Ice[], world: Point, least: number, planet?: Point): boolean {
  if (nearTelescope(ball.home) || nearTelescope(ball.now) || !onMap(ball.now, EDGE)) return false
  if (others.some((o) => [o.home, o.now].some((p) => far(p, ball.home) < 1.5 || far(p, ball.now) < 1.5))) return false
  const line = lineOf(ball)
  if (planet && [ball.home, ball.now].some((p) => far(p, planet) < 1.3)) return false
  if (ball.by === 'planet') return far(ball.home, planet!) > 2.2 && far(ball.home, planet!) < 3.6 && beside(line, world) > WRONG
  if (planet && (beside(line, planet) < 1.4 || far(ball.home, planet) - far(ball.home, world) < 0.8)) return false
  return far(ball.home, world) >= least
}

function isFair({ ice, hidden, path, planet }: Sky, hasProbes: boolean): boolean {
  const nights = [
    { balls: right(ice).filter((b) => !b.before), world: path?.now ?? hidden },
    { balls: right(ice).filter((b) => b.before), world: path?.before ?? hidden },
  ]
  for (const { balls, world } of nights) {
    const crossesWell = (a: Ice, b: Ice) => {
      const angle = between(angleTo(a.home, world), angleTo(b.home, world))
      return angle > CROSSING.least && angle < CROSSING.most
    }
    if (!balls.every((a, i) => balls.every((b, j) => j <= i || crossesWell(a, b)))) return false
  }
  const all = ice.map(lineOf)
  if (path) {
    // No ice may lie on a spot he has to find, and nothing may give away the last one: no lines from different nights that happen to meet there.
    if (ice.some((b) => [hidden, path.now, path.before].some((p) => far(b.home, p) < 1.5 || far(b.now, p) < 1.5))) return false
    return !all.some((a, i) => all.slice(i + 1).some((b) => far(meet(a, b) ?? { x: 99, y: 99 }, hidden) < WRONG))
  }
  if (!planet) return true
  if (hasProbes) return reach(hidden, planet) > LEAST_REACH
  // If he follows the wrong ball, his lines cross somewhere too, so he has to think about which one to leave out.
  const wrong = ice.filter((b) => b.by === 'planet')
  const traps = wrong.flatMap((a) => right(ice).map((b) => meet(lineOf(a), lineOf(b)))).filter((p) => p && onMap(p))
  return traps.length > 0 && traps.every((p) => far(p!, hidden) > WRONG)
}
