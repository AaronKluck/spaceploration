import { MathUtils, Vector3 } from 'three'
import { inStorm, spot, stripes, toLat, type Storm } from '../features'
import type { World } from '../worlds'

/** The color of the clouds from north to south, and the latitude where each stripe ends. Pale ones are zones, and dark ones are belts. */
const CLOUDS: [to: number, color: string][] = [
  [68, '#4a5f7c'], [58, '#8a8d92'], [51, '#b7a48f'], [46, '#8f7560'], [41, '#d9c4a4'], [37, '#a87b58'], [30, '#ead9ba'], [25, '#b9774a'],
  [18, '#f4e8cf'], [13, '#a54f2b'], [9, '#8c3d22'], [6, '#c9824f'], [2, '#f0dcb4'], [-3, '#fbf0d6'], [-7, '#efdcb6'], [-11, '#a5512e'],
  [-14, '#c98c5e'], [-19, '#95452a'], [-27, '#f6ead2'], [-31, '#c0875a'], [-36, '#eadabd'], [-46, '#b28762'], [-51, '#dcc8a8'], [-57, '#94785f'],
  [-67, '#a89a8b'], [-90, '#4a5f7c'],
]
const storm = (lat: number, lon: number, size: number, wide = 1): Storm => ({ ...spot(lat, lon, size), wide })
const RED_SPOT = storm(-22, -60, 7.5, 1.6)
const LITTLE_RED = storm(-33, -15, 3, 1.4)
const PEARLS = Array.from({ length: 8 }, (_, i) => storm(-41, 100 + i * 11, 3.1, 1.15))
/** A storm at each pole with a ring of storms around it: eight in the north, six in the south. */
const POLAR = [
  ...[90, -90].map((lat) => storm(lat * 0.999, 0, 4.6)),
  ...Array.from({ length: 8 }, (_, i) => storm(78.5, i * 45, 4.3)),
  ...Array.from({ length: 6 }, (_, i) => storm(-80, i * 60, 4.6)),
]
/** Dark holes in the clouds, evenly spaced just north of the equator. */
const HOLES = Array.from({ length: 10 }, (_, i) => storm(7, -170 + i * 36, 2.7, 2.6))

const inNearest = (d: Vector3, storms: Storm[]): number => Math.min(...storms.map((s) => inStorm(d, s)))

export const jupiter: World = {
  tilt: MathUtils.degToRad(-3),
  storms: [RED_SPOT, LITTLE_RED, ...PEARLS, ...POLAR],
  surface(d) {
    // Spinning really fast makes it wide in the middle and flat at the poles.
    const height = -0.26 * d.y * d.y
    const red = inStorm(d, RED_SPOT)
    if (red < 1) return { color: red < 0.45 ? '#b5341c' : red < 0.75 ? '#cc4a2a' : '#de6d43', height }
    if (red < 1.35) return { color: '#fbf0dc', height }
    if (inStorm(d, LITTLE_RED) < 1) return { color: '#cf7d55', height }
    const pearl = inNearest(d, PEARLS)
    if (pearl < 1) return { color: '#ffffff', height }
    if (pearl < 1.5) return { color: '#8f6248', height }
    const hole = inNearest(d, HOLES)
    if (hole < 1) return { color: hole < 0.65 ? '#2c4a78' : '#5877a0', height }
    const flower = POLAR.find((s) => inStorm(d, s) < 1)
    if (flower) return { color: stripes(d, flower, 2) ? '#f4f7fa' : '#7f97b3', height }
    const lat = toLat(d)
    return { color: CLOUDS.find(([to]) => lat >= to)![1], height }
  },
}
