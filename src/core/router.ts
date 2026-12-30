import type { Cluster, PlaceId, RocketGoal } from '../content/places'
import type { StopId } from '../content/stops'
import { show, type Screen } from './engine'

export type Route =
  | { name: 'title' }
  /** `around` opens it close to a planet and its moons, or to the asteroid belt. With `isHome`, he just came home from the last star. */
  | { name: 'map'; travelTo?: PlaceId; around?: Cluster; isHome?: boolean }
  /** The strange pieces from the moons, put together. */
  | { name: 'starMap' }
  /** Behind the round door in the ruins. */
  | { name: 'secretRoom' }
  /** The page of stars, after he has the warp drive. */
  | { name: 'stars'; fromHome?: boolean }
  | { name: 'warp'; to: StopId }
  /** Another star, and what is around it: what is real, or how the warp ship painted it. Nobody greets him if he `isBack` from something there. */
  | { name: 'stop'; id: StopId; isPainted?: boolean; isBack?: boolean }
  /** The made-up world on one of the painted planets. */
  | { name: 'imagined'; id: StopId }
  /** What he can watch there, once he has won the jar. */
  | { name: 'finale'; id: StopId }
  /** From the last star back to our Sun, past all the others. */
  | { name: 'flightHome' }
  | { name: 'hangar'; target: RocketGoal }
  | { name: 'place'; id: PlaceId }
  /** Whatever earns the prize there, such as digging. Without `stars`, he plays for the next star he does not have. */
  | { name: 'puzzle'; id: PlaceId | StopId; stars?: number }
  /** Something to dig for, where the puzzle is something else. */
  | { name: 'dig'; id: PlaceId | StopId }

type Factories = { [N in Route['name']]: (route: Extract<Route, { name: N }>) => Screen }

let factories: Factories

/** Called once at start-up. Screens import `go`, never each other. */
export function setRoutes(f: Factories): void {
  factories = f
}

export function go(route: Route): void {
  const make = factories[route.name] as (r: Route) => Screen
  show(() => make(route))
}
