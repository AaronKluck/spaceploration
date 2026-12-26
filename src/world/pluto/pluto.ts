import { MathUtils, Vector3 } from 'three'
import { craterAt, fbm, offset, scatterCraters, spot, toLat, toLon, within } from '../features'
import type { Surface, World } from '../worlds'

/**
 * The middle of the heart, from the names paper: https://rossbeyer.net/science/archive/Beyer-Showalter_2021_Pluto-Charon-Nomenclature.pdf
 * Its left half is a basin full of soft ice. Its right half is snow on top of rough ground.
 */
export const HEART = { lat: 9, lon: 183 }
const HEART_AT = spot(HEART.lat, HEART.lon, 29)
/** Two wide mountains with a deep hole on top. Bigger than the real ones, and a bit farther from the heart, so that he can find them. */
const ICE_VOLCANOES = [spot(-30, 160, 7), spot(-42, 176, 7.5)]
const BURNEY = spot(47, 134, 8)
/** Dark patches in a row, all the way around the side without a heart. */
const KNUCKLES = [spot(-3, 14, 10), spot(-6, -12, 9), spot(-4, -40, 11), spot(-8, -68, 9), spot(-5, -92, 7)]
/** Rows of tall, thin ice blades. */
const BLADES = [spot(20, -126, 15), spot(5, -128, 13), spot(30, -110, 11)]
/** From the tail to the head, just left of the heart. */
const WHALE = { from: 48, to: 153, lat: -9 }

const isOld = (at: Vector3): boolean =>
  within(at, HEART_AT) > 1.45 && [BURNEY, ...ICE_VOLCANOES].every((s) => within(at, s) > 1.5) && BLADES.every((s) => within(at, s) > 1.15) && !whaleAt(at, 0)
const CRATERS = scatterCraters(130, 1.4, 5.5, 11.3).filter((c) => isOld(c.at))

/** Below zero inside the heart. `x` is how far to the east, from -1 to 1. */
function heartAt(d: Vector3, wobble: number): { edge: number; x: number } {
  if (d.dot(HEART_AT.at) < 0.5) return { edge: 9, x: 0 }
  const [east, north] = offset(d, HEART_AT)
  const x = east / HEART_AT.size + wobble * 0.3
  const y = north / HEART_AT.size + wobble * 0.3
  return { edge: x * x + (1.2 * y + 0.24 - 0.8 * Math.sqrt(Math.abs(x))) ** 2 - 1, x }
}

/** A long, dark shape with a big head and a split tail. */
function whaleAt(d: Vector3, wobble: number): boolean {
  const lon = MathUtils.euclideanModulo(toLon(d), 360)
  const t = (lon - WHALE.from) / (WHALE.to - WHALE.from)
  if (t < 0 || t > 1) return false
  const off = toLat(d) - WHALE.lat - Math.sin(t * 3.4) * 4 + wobble * 9
  if (t < 0.2) return Math.abs(Math.abs(off) - (0.2 - t) * 52) < 3.4 + t * 6
  return Math.abs(off) < 4 + 11 * Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.42) ** 2)) * (t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 4)) : 1)
}

/** Water ice floats like a cork in the soft ice of the heart, so its mountains pile up along the left edge. */
const inMountains = (edge: number, x: number, d: Vector3): boolean => x < -0.3 && edge > 0 && edge < 0.34 && fbm(d, 16, 2, 3.7) > 0.03

function heart(d: Vector3, x: number): Surface {
  if (x > 0.06) return { color: fbm(d, 14, 2, 8.2) > 0.05 ? '#fff3df' : '#f3e2c6', height: 0.015 }
  // The ice slowly turns over like thick soup, which makes these shapes.
  const cell = Math.min(Math.abs(fbm(d, 5.5, 1, 4.4)), Math.abs(fbm(d, 5.5, 1, 14.4)))
  return { color: cell < 0.016 ? '#ecdab9' : '#fffaf0', height: -0.02 }
}

function iceVolcano(d: Vector3): Surface | undefined {
  const r = Math.min(...ICE_VOLCANOES.map((s) => within(d, s)))
  if (r > 1.12) return undefined
  if (r < 0.34) return { color: '#3f2a22', height: 0.01 }
  if (r < 0.52) return { color: '#fff3df', height: 0.13 }
  if (r < 1) return { color: fbm(d, 20, 2, 5.5) > 0 ? '#c79f7c' : '#a87f63', height: 0.15 * (1 - r) + 0.02 }
  return { color: '#6d4b3a', height: 0 }
}

function blades(d: Vector3, wobble: number): Surface | undefined {
  const patch = BLADES.some((s) => within(d, s) + wobble * 0.7 < 1)
  if (!patch) return undefined
  const [east, north] = offset(d, BLADES[1])
  const ridge = Math.sin((east * 0.93 + north * 0.36 + wobble * 5) * 1.75)
  return ridge > 0.1 ? { color: '#fbe9cd', height: 0.05 } : { color: '#8b4f38', height: -0.02 }
}

export const pluto: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 31.7)
    const volcano = iceVolcano(d)
    if (volcano) return volcano
    const { edge, x } = heartAt(d, wobble)
    if (inMountains(edge, x, d)) return { color: '#9b8674', height: 0.075 }
    if (edge < 0) return heart(d, x)
    const crater = within(d, BURNEY)
    if (crater < 1.05) {
      const isRing = crater > 0.88 || Math.abs(crater - 0.5) < 0.07
      return { color: isRing ? '#f3dfbd' : crater < 0.45 ? '#8d6547' : '#a37b59', height: isRing ? 0.04 : -0.03 }
    }
    const small = craterAt(d, CRATERS)
    if (whaleAt(d, wobble)) {
      // Snow of frozen methane on the mountaintops.
      if (fbm(d, 13, 2, 6.6) > 0.235) return { color: '#f8e8d4', height: 0.06 }
      return { color: wobble > 0.05 ? '#4a2013' : '#38170e', height: 0 }
    }
    const spiky = blades(d, wobble)
    if (spiky) return spiky
    if (KNUCKLES.some((s) => within(d, s) < 1 + wobble * 1.1)) return { color: '#5a2c1c', height: 0 }
    if (small < 0.72) return { color: '#93704f', height: -0.02 }
    if (small < 1) return { color: '#ecd6b2', height: 0.025 }
    return plains(d, wobble)
  },
}

const POLE = spot(89.9, 0, 26)

/** Yellow ice near the north pole, with canyons, and tan and pinkish ground around the middle. */
function plains(d: Vector3, wobble: number): Surface {
  const lat = toLat(d)
  if (lat > 60 && lat < 84 && Math.abs(offset(d, POLE)[0] - 5 * Math.sin(lat * 0.35)) % 15 < 1.7 + wobble * 6) return { color: '#b8935a', height: -0.03 }
  if (lat > 58 + wobble * 22) return { color: wobble > 0.06 ? '#ecd294' : '#dfc07f', height: 0.012 }
  if (lat < -22 + wobble * 30) return { color: wobble > 0.04 ? '#b38a69' : '#9d7355', height: 0.005 }
  return { color: wobble > 0.1 ? '#dcbd96' : wobble > -0.07 ? '#cba982' : '#b98f6b', height: 0.01 }
}
