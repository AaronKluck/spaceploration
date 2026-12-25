import { MathUtils, Vector3 } from 'three'
import { fbm, latLon, offset, scatterCraters, spot, stripes, within } from '../features'
import type { Surface, World } from '../worlds'

const RUST = '#8e4f35'

/** A long crack from one spot to another. */
interface Crack {
  /** Points straight out from the flat circle that the crack follows around the world. */
  axis: Vector3
  middle: Vector3
  /** The cosine of the angle from the middle to either end. */
  reach: number
  /** Degrees from the middle of the line to its edge. */
  size: number
}

function crack(from: Vector3, to: Vector3, size: number): Crack {
  const middle = from.clone().add(to).normalize()
  return { axis: new Vector3().crossVectors(from, to).normalize(), middle, reach: middle.dot(from), size }
}

/** Some of the biggest ones, close to where they really are. Two of them cross in a big X beside the broken ice. */
const BIG_CRACKS = [
  crack(latLon(-28, 28), latLon(46, 140), 1),
  crack(latLon(50, 30), latLon(-22, 142), 1),
  crack(latLon(58, 40), latLon(14, -165), 1.1),
  crack(latLon(40, 178), latLon(-34, -96), 0.9),
  crack(latLon(-46, -20), latLon(-34, 135), 1),
  crack(latLon(-12, -58), latLon(56, 40), 0.9),
  crack(latLon(24, -120), latLon(8, -10), 0.9),
]
const SMALL_CRACKS = scatterCraters(110, 0.4, 0.75, 5.1).map(({ at, size }, i) => {
  const along = new Vector3(Math.sin(i * 7.3), Math.cos(i * 3.1), Math.sin(i * 5.7 + 1)).cross(at).normalize()
  const half = 0.2 + Math.abs(Math.sin(i * 2.9)) * 0.55
  const end = (way: number) => at.clone().addScaledVector(along, way * half).normalize()
  return crack(end(-1), end(1), size)
})
const TARA = spot(-10, -75, 13)
const CONAMARA = spot(10, 87, 11)
const TYRE = spot(34, -144, 13)
const TYRE_RINGS = [0.36, 0.57, 0.78, 1]
const PWYLL = spot(-26, 89, 2.4)
const CURVES = spot(-58, 175, 28)
const SMOOTH_SPOTS = [TARA, CONAMARA, TYRE, CURVES]

/** 0 in the middle of the nearest crack, 1 at its edge. */
function crackAt(d: Vector3, cracks: Crack[], wobble: number): number {
  let nearest = 9
  for (const { axis, middle, reach, size } of cracks) {
    const along = d.dot(middle)
    if (along < reach) continue
    // Thinner toward the ends.
    const wide = size * Math.min(1, 0.4 + (3 * (along - reach)) / (1 - reach))
    nearest = Math.min(nearest, Math.abs(MathUtils.radToDeg(Math.asin(d.dot(axis))) + wobble * 7) / wide)
  }
  return nearest
}

/** Rows of arcs, like the path of a bouncing ball. True on the line. */
function onCurves(d: Vector3): boolean {
  if (within(d, CURVES) > 1) return false
  const [x, y] = offset(d, CURVES)
  const [wide, tall] = [9, 6.5]
  const a = (Math.PI * x) / wide
  const steep = Math.hypot(1, ((Math.PI * tall) / wide) * Math.sin(a))
  return [-10, 1, 12].some((row) => Math.abs(y - row + tall / 2 - tall * Math.abs(Math.cos(a))) / steep < 0.62)
}

/** Which piece of broken ice this is, and how far it is from the next piece. */
function pieceAt(d: Vector3): { id: number; gap: number } {
  const [x, y] = offset(d, CONAMARA).map((n) => n / 3.6)
  const [column, row] = [Math.round(x), Math.round(y)]
  let [best, second, id] = [9, 9, 0]
  for (let i = column - 2; i <= column + 2; i++) {
    for (let j = row - 2; j <= row + 2; j++) {
      const n = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1
      const away = Math.hypot(x - i - n * 0.7 + 0.35, y - j - ((n * 7) % 1) * 0.7 + 0.35)
      if (away < best) [best, second, id] = [away, best, n]
      else if (away < second) second = away
    }
  }
  return { id, gap: second - best }
}

function brokenIce(d: Vector3): Surface {
  const { id, gap } = pieceAt(d)
  if (gap < 0.2) return { color: RUST, height: -0.012 }
  return { color: id < 0.35 ? '#ffffff' : id < 0.7 ? '#dfe9ee' : '#c3d5df', height: id * 0.012 }
}

/** Everything here is nearly flat, because Europa is one of the smoothest worlds there is. */
export const europa: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 2.2, 2, 31.7)
    const speckle = fbm(d, 9, 4, 12.3)
    const broken = within(d, CONAMARA) + speckle * 0.7
    if (broken < 1) return brokenIce(d)
    if (broken < 1.25) return { color: '#a8694c', height: 0 }
    const rings = within(d, TYRE) + speckle * 0.06
    if (TYRE_RINGS.some((r) => Math.abs(rings - r) < 0.045)) return { color: RUST, height: -0.006 }
    if (rings < 0.18) return { color: '#b98a6d', height: 0 }
    if (rings < 1) return { color: '#ece8e0', height: 0 }
    if (onCurves(d)) return { color: RUST, height: -0.006 }
    const splash = within(d, PWYLL)
    if (splash < 1) return { color: '#7d5442', height: -0.01 }
    if (splash < 6 && stripes(d, PWYLL, 7, 0.2 + splash * 0.1)) return { color: '#ffffff', height: 0 }
    const big = crackAt(d, BIG_CRACKS, wobble)
    // Many of the biggest ones really have a pale stripe down the middle.
    if (big < 1) return { color: big < 0.33 ? '#ead9c9' : RUST, height: 0 }
    const salt = within(d, TARA) + wobble * 0.5 + speckle * 0.5
    if (salt < 1) return { color: speckle > -0.06 && salt < 0.85 ? '#e9b92e' : '#f0d57a', height: 0 }
    const small = SMOOTH_SPOTS.some((s) => within(d, s) < 1.1) ? 9 : crackAt(d, SMALL_CRACKS, wobble)
    if (small < 1) return { color: '#a86f55', height: 0 }
    // The side that faces backward on its way around Jupiter is darker.
    const rusty = speckle + wobble * 0.4 + d.dot(latLon(0, 90)) * 0.1
    return { color: rusty > 0.19 ? '#b88468' : rusty > 0.09 ? '#d9c0ae' : rusty > -0.06 ? '#efe9e1' : '#dfe9ee', height: 0 }
  },
}
