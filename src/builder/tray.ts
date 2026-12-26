import type { Design, PartKind } from './rules'

/** How many of each part there are to build with. */
export type Tray = Partial<Record<PartKind, number>>

export const partsIn = (tray: Tray): PartKind[] => Object.keys(tray) as PartKind[]

/** Never below zero, even if a rocket he saved earlier used more than the tray holds now. */
export function leftOf(tray: Tray, d: Design, part: PartKind): number {
  return Math.max(0, (tray[part] ?? 0) - used(d, part))
}

function used(d: Design, part: PartKind): number {
  if (part === 'booster') return Number(d.left) + Number(d.right)
  if (part === 'fins') return Number(d.fins)
  if (part === 'sunShield') return Number(!!d.shield)
  if (part === 'solarWings') return Number(!!d.wings)
  if (part === 'nuclearBattery') return Number(!!d.battery)
  return d.stack.filter((p) => p === part).length
}
