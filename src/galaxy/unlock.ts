import { WARP_DRIVE } from '../content/place'
import { stops, type StopId } from '../content/stops'
import { save } from '../save/save'

/** He earns the warp drive at the alien ruins. */
export const hasWarp = (): boolean => save.earned.includes(WARP_DRIVE)

/** He can warp, but has not been to another star yet. */
export const seeksStars = (): boolean => hasWarp() && !save.stops.length

/** Stars he can jump to now. */
export const canWarpTo = (id: StopId): boolean => hasWarp() && (stops[id].requires ?? []).every((prize) => save.earned.includes(prize))
