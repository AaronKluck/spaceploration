import type { PlaceId, RocketGoal } from '../content/places'
import { show, type Screen } from './engine'

export type Route =
  | { name: 'title' }
  /** `around` opens it close to a planet, to pick one of its moons. */
  | { name: 'map'; travelTo?: PlaceId; around?: PlaceId }
  | { name: 'hangar'; target: RocketGoal }
  | { name: 'place'; id: PlaceId }
  | { name: 'land'; id: PlaceId }
  /** Whatever earns the prize there, such as digging. Without `stars`, he plays for the next star he does not have. */
  | { name: 'puzzle'; id: PlaceId; stars?: number }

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
