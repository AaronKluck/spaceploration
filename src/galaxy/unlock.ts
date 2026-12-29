import { WARP_DRIVE } from '../content/place'
import { starlight } from '../content/starlight'
import { stops, type StopId } from '../content/stops'
import { save } from '../save/save'

/** He earns the warp drive at the alien ruins. */
export const hasWarp = (): boolean => save.earned.includes(WARP_DRIVE)

/** He can warp, but has not been to another star yet. */
export const seeksStars = (): boolean => hasWarp() && !save.stops.length

/** Stars he can jump to now. */
export const canWarpTo = (id: StopId): boolean => hasWarp() && (stops[id].requires ?? []).every((prize) => save.earned.includes(prize))

/** The nearest star he can jump to where he has not won the jar of starlight yet. That jar brings him closer to every star that is still too far away. */
export const nextJarAt = (): StopId | undefined =>
  (Object.keys(stops) as StopId[]).find((id) => canWarpTo(id) && !save.earned.includes(starlight(id).reward))
