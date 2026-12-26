import type { Vector3 } from 'three'
import { craterAt, fbm, latLon, offset, scatterCraters, spot, toLat, within } from '../features'
import type { Surface, World } from '../worlds'

/** The melon skin fills most of Bubembe Regio. */
const MELON = spot(18, -28, 30)
/** Ruach Planitia, a flat lake of ice inside low steps: https://planetarynames.wr.usgs.gov/Feature/5208 */
const LAKE = spot(28, 24, 10)
/** Leviathan Patera, probably where the icy lava came out: https://planetarynames.wr.usgs.gov/Feature/3368 */
const VENT = spot(15, 33, 2.6)
/** A long valley where the ice pulled apart, with a ridge down its middle: https://science.nasa.gov/photojournal/triton-faults */
const VALLEY = { from: latLon(-9, 52), to: latLon(34, 92) }
const VALLEY_AXIS = VALLEY.from.clone().cross(VALLEY.to).normalize()
const VALLEY_MIDDLE = VALLEY.from.clone().add(VALLEY.to).normalize()
const VALLEY_REACH = VALLEY_MIDDLE.dot(VALLEY.from)

/** Where dark smoke comes out of the ice, near the south pole. The two that Voyager 2 saw going off are the first two. */
export const PLUMES = [
  { lat: -49, lon: 2 },
  { lat: -57, lon: 35 },
]
/** The dark smudges that the wind left there, and at older holes. */
const SMUDGES = [...PLUMES, { lat: -44, lon: -26 }, { lat: -38, lon: 22 }, { lat: -60, lon: -14 }, { lat: -36, lon: -4 }, { lat: -52, lon: -48 }, { lat: -46, lon: 58 }, { lat: -66, lon: 12 }].map(
  ({ lat, lon }, i) => ({ at: spot(lat, lon, 1), long: 11 + (i % 3) * 2.5 }),
)
const CRATERS = scatterCraters(34, 0.7, 1.9, 8.8)
/** Only a robot's quick visit has shown us this moon, so the side away from it is still a mystery. */
const UNSEEN = latLon(-12, -165)

/** How much dark dust lies here: 2 close to a hole in the ice, 1 where it gets thin, and 0 on clean ice. */
function dustAt(d: Vector3, wobble: number): number {
  let most = 0
  for (const { at, long } of SMUDGES) {
    if (d.dot(at.at) < 0.93) continue
    const [east, north] = offset(d, at)
    // The wind blew them all the same way, and they get wider and thinner.
    const x = east * 0.86 + north * 0.5
    const y = north * 0.86 - east * 0.5 + wobble * 3
    const wide = 0.7 + x * 0.14
    if (x < -1 || x > long || Math.abs(y) > wide * 1.5 || wobble * 2 + 1.05 < x / long) continue
    most = Math.max(most, Math.abs(y) < wide * 0.75 && x < long * 0.6 + wobble * 8 ? 2 : 1)
  }
  return most
}

/** Round dimples with thin walls between them, like the net on a melon. */
function melonSkin(d: Vector3, wobble: number): Surface {
  const [x, y] = offset(d, MELON).map((n) => (n + wobble * 2) / 4.6)
  const [column, row] = [Math.round(x), Math.round(y)]
  let [best, second] = [9, 9]
  for (let i = column - 2; i <= column + 2; i++) {
    for (let j = row - 2; j <= row + 2; j++) {
      const n = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1
      const away = Math.hypot(x - i - n * 0.6 + 0.3, y - j - ((n * 7) % 1) * 0.6 + 0.3)
      if (away < best) [best, second] = [away, best]
      else if (away < second) second = away
    }
  }
  const wall = second - best
  if (wall < 0.17) return { color: '#eadfc4', height: 0.05 }
  return { color: wall < 0.42 ? '#8f9f86' : '#6f8573', height: wall < 0.42 ? 0 : -0.035 }
}

export const triton: World = {
  tilt: 0,
  // Below the middle, where its best side is.
  plumes: PLUMES,
  surface(d) {
    const wobble = fbm(d, 4, 3, 63.1)
    const fine = fbm(d, 15, 3, 9.4)
    if (d.dot(UNSEEN) > 0.32 + wobble * 0.12) return { color: wobble > 0.06 ? '#b3aba7' : wobble < -0.1 ? '#978f8d' : '#a59d9a', height: 0 }
    const lat = toLat(d) + wobble * 18
    if (lat < -24) {
      // Dust lies flat on the ice.
      const dust = dustAt(d, fine)
      const color = dust ? ['#b3928f', '#6e565b'][dust - 1] : fine > 0.1 ? '#fff3ee' : wobble > 0 ? '#f7d9d2' : '#efc4bd'
      return { color, height: 0.012 }
    }
    // A bluish edge of fresh frost.
    if (lat < -17) return { color: '#cfe0e6', height: 0.008 }
    const lake = within(d, LAKE) + fine * 0.16
    if (lake < 0.68) return { color: '#dfe9ea', height: -0.05 }
    if (lake < 0.86) return { color: '#b9c9c6', height: -0.02 }
    if (lake < 1.02) return { color: '#7f7a72', height: 0.02 }
    const vent = within(d, VENT)
    if (vent < 0.55) return { color: '#4d4543', height: -0.04 }
    if (vent < 1) return { color: '#d8c4b4', height: 0.03 }
    const along = d.dot(VALLEY_MIDDLE)
    if (along > VALLEY_REACH) {
      const across = Math.abs((Math.asin(d.dot(VALLEY_AXIS)) * 180) / Math.PI + wobble * 2)
      if (across < 0.45) return { color: '#efe4d6', height: 0.02 }
      if (across < 1.5) return { color: '#6d625e', height: -0.04 }
      if (across < 2.1) return { color: '#e6d5c6', height: 0.03 }
    }
    if (within(d, MELON) + wobble * 0.6 < 1) return melonSkin(d, fine)
    const crater = craterAt(d, CRATERS)
    if (crater < 0.6) return { color: '#7d7069', height: -0.03 }
    if (crater < 1) return { color: '#dccbbd', height: 0.02 }
    return { color: wobble > 0.1 ? '#cdb9ab' : wobble < -0.12 ? '#a8958a' : '#bca79a', height: 0.004 }
  },
}
