/** How far apart stars really are. No 3D in here, so it can be tested on its own. */
import type { Stop } from '../content/stops'

type Where = Pick<Stop, 'lightYears' | 'direction'>

const RADIANS = Math.PI / 180

/** Where a star is, in light-years from our Sun. */
function spot({ lightYears, direction: { around, up } }: Where): [number, number, number] {
  const flat = Math.cos(up * RADIANS) * lightYears
  return [flat * Math.cos(around * RADIANS), flat * Math.sin(around * RADIANS), Math.sin(up * RADIANS) * lightYears]
}

/** How long the jump is, in light-years. Without a star to start from, he comes from home. */
export function jumpLength(from: Where | undefined, to: Where): number {
  if (!from) return to.lightYears
  const start = spot(from)
  return Math.hypot(...spot(to).map((v, i) => v - start[i]))
}

/** As exact as he needs it: 4.2, 42, 840 or 5,800. */
export function rounded(lightYears: number): string {
  if (lightYears < 10) return lightYears.toFixed(1)
  const step = lightYears < 100 ? 1 : 10 ** (Math.floor(Math.log10(lightYears)) - 1)
  return (Math.round(lightYears / step) * step).toLocaleString('en-US')
}
