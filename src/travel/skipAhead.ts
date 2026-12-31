/** Saved games that are just far enough to open something. No 3D in here, so it can be tested on its own. */
import type { PartKind } from '../builder/rules'
import { WARP_DRIVE } from '../content/place'
import { places, type PlaceId, type Sight } from '../content/places'
import { stops, type Stop, type StopId } from '../content/stops'
import { freshProgress, type Progress } from '../save/progress'
import { CROSSING_FOUND, MOONS, STAR_MAP_SEEN } from './pieces'

type Goal = Pick<Sight, 'requires' | 'moonOf'>

export const SKIPS: { name: string; make: () => Progress }[] = [
  { name: 'Pluto', make: plutoNext },
  { name: 'Alpha Centauri', make: () => withWarp(stops.alphaCentauri) },
  { name: 'Sagittarius A*', make: () => withWarp(stops.sagittariusA) },
]

/** The map also points to one moon at each planet before Pluto. He has been there and has seen the star map, so that it only points to Pluto. */
function plutoNext(): Progress {
  const game = just(places.pluto)
  for (const moon of MOONS.filter((id) => !(places[id] as Sight).sideTrip)) finish(game, moon)
  game.told.push(STAR_MAP_SEEN)
  return game
}

/** Only what this needs. Having a prize counts as one star in its puzzle. */
function just(goal: Goal): Progress {
  const game = freshProgress()
  getReady(game, goal)
  return game
}

/** The ruins with the warp drive open once he has the pieces from the moons. He gets all of them. */
function withWarp(goal: Goal): Progress {
  const game = just({ requires: [WARP_DRIVE, ...(goal.requires ?? [])] })
  for (const moon of MOONS) finish(game, moon)
  game.told.push(STAR_MAP_SEEN, CROSSING_FOUND)
  return game
}

function getReady(game: Progress, { requires = [], moonOf }: Goal): void {
  if (moonOf) finish(game, moonOf)
  for (const prize of requires) win(game, prize)
}

/** Wins a prize where it is hidden, after everything that is needed to get there. */
function win(game: Progress, prize: PartKind): void {
  if (game.earned.includes(prize)) return
  const place = (Object.keys(places) as PlaceId[]).find((id) => (places[id] as Sight).puzzle?.reward === prize)
  if (place) return finish(game, place)
  const stop = (Object.keys(stops) as StopId[]).find((id) => stops[id].imagined.puzzle.reward === prize)!
  getReady(game, stops[stop] as Stop)
  game.stops.push(stop)
  game.earned.push(prize)
}

function finish(game: Progress, id: PlaceId): void {
  if (game.visited.includes(id)) return
  const place: Sight = places[id]
  getReady(game, place)
  game.visited.push(id)
  if (place.puzzle) game.earned.push(place.puzzle.reward)
}
