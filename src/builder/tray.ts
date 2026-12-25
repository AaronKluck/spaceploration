import type { Design, PartKind } from './rules'

/** How many of each part there are to build with. */
export type Tray = Partial<Record<PartKind, number>>

export const partsIn = (tray: Tray): PartKind[] => Object.keys(tray) as PartKind[]

export function leftOf(tray: Tray, d: Design, part: PartKind): number {
  return (tray[part] ?? 0) - used(d, part)
}

function used(d: Design, part: PartKind): number {
  if (part === 'booster') return Number(d.left) + Number(d.right)
  if (part === 'fins') return Number(d.fins)
  return d.stack.filter((p) => p === part).length
}
