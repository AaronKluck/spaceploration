import { MathUtils, type Vector3 } from 'three'
import { bump, craterAt, fbm, scatterCraters, spot, toLat, toLon, within } from '../features'
import type { Surface, World } from '../worlds'

const DARK = { floor: '#372b24', rim: '#7d6757', light: '#5f4d41', plain: '#4f4036' }
const BRIGHT = { floor: '#cfc8bd', rim: '#ffffff', light: '#f6f3ee', plain: '#e6e1d9' }
/** The middle of the dark half. It always faces the way the moon is flying. */
const FRONT = -90
/** Two giant craters. The first one is younger, and covers a piece of the other: Engelier and Gerin. */
const YOUNG = spot(-40.5, 95, 19)
const OLD = spot(-45, 127, 17)
/** Falsaron and Turgis, two big old basins on the dark side and beside it. */
const BASINS = [spot(34, -83, 16), spot(17, -28, 19)]
/** Bright craters with dark dust at the bottom. */
const STAINED = [spot(13, 36, 5.4), spot(4, 48, 4.6), spot(20, 50, 3.8), spot(2, 34, 3.4), spot(-6, 42, 3.8)]
const CRATERS = scatterCraters(330, 1.4, 5.5, 12.9).filter(
  ({ at }) => Math.abs(toLat(at)) > 6 && within(at, YOUNG) > 1.15 && within(at, OLD) > 1.1 && STAINED.every((s) => within(at, s) > 2.1),
)

/** 1 on the edge of the dark half, and less inside it. The poles are bright. */
function darkness(d: Vector3, wobble: number): number {
  const around = MathUtils.euclideanModulo(toLon(d) - FRONT + 180, 360) - 180
  return Math.hypot(around / 87, toLat(d) / 52) + wobble * 0.3
}

/** The mountains along the middle, from 0 to 1. On the bright side they are single peaks, with gaps in between. */
function ridgeAt(d: Vector3, isDark: boolean, wobble: number): number {
  const lon = toLon(d)
  if (lon > -6 && lon < 145) return 0
  const peaks = 0.75 + 0.25 * Math.sin(lon * 0.62) * Math.sin(lon * 0.23 + 1)
  const start = lon > 0 ? 1 : MathUtils.smoothstep(-lon, 6, 34)
  return start * bump((toLat(d) + wobble * 2.4) / 2.3) * (isDark ? peaks : Math.max(0, Math.sin(lon * 0.45)))
}

/** The two giant craters, one on top of the other. */
function giantsAt(d: Vector3, wobble: number): Surface | undefined {
  const young = within(d, YOUNG) + wobble * 0.05
  if (young < 0.12) return { color: '#ffffff', height: 0.02 }
  if (young < 0.86) return { color: wobble > 0.02 ? '#a99c8d' : '#c9c1b5', height: -0.09 }
  if (young < 1.04) return { color: '#ffffff', height: 0.06 }
  const old = within(d, OLD) + wobble * 0.05
  if (old < 0.86) return { color: wobble > 0.05 ? '#b5aa9c' : '#d3ccc2', height: -0.06 }
  if (old < 1.04) return { color: '#fbfaf7', height: 0.045 }
}

function stainedAt(d: Vector3): Surface | undefined {
  const crater = craterAt(d, STAINED)
  if (crater < 0.7) return { color: '#2a201b', height: -0.05 }
  if (crater < 1) return { color: '#ffffff', height: 0.04 }
}

/** Everything else: small craters, and the old basins under them. */
function groundAt(d: Vector3, isDark: boolean, wobble: number): Surface {
  const colors = isDark ? DARK : BRIGHT
  const basin = Math.min(...BASINS.map((s) => within(d, s))) + wobble * 0.08
  const height = basin < 0.9 ? -0.05 : basin < 1.05 ? 0.045 : 0.01
  const crater = craterAt(d, CRATERS)
  if (crater < 0.72) return { color: colors.floor, height: height - 0.035 }
  if (crater < 1 || height > 0.04) return { color: colors.rim, height: height + 0.022 }
  return { color: wobble > 0.09 ? colors.light : colors.plain, height }
}

export const iapetus: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 5, 3, 44.1)
    const isDark = darkness(d, wobble) < 1
    const ridge = ridgeAt(d, isDark, wobble)
    if (ridge > 0.2) return { color: !isDark ? '#ffffff' : ridge > 0.7 ? '#a48a74' : '#7a6454', height: 0.24 * ridge }
    return giantsAt(d, wobble) ?? stainedAt(d) ?? groundAt(d, isDark, wobble)
  },
}
