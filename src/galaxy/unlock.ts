import type { PartKind } from '../builder/rules'
import { stops, type StopId } from '../content/stops'
import { save } from '../save/save'

/** Earned at the alien ruins. Their branch names the prize the same in src/content/place.ts: after the merge, use that one. */
export const WARP_DRIVE = 'warpDrive' as string as PartKind

export const hasWarp = (): boolean => save.earned.includes(WARP_DRIVE)

/** Stars he can jump to now. */
export const canWarpTo = (id: StopId): boolean => hasWarp() && (stops[id].requires ?? []).every((prize) => save.earned.includes(prize))
