import { MathUtils, Vector3 } from 'three'
import { fbm, inStorm, offset, spot, toLat, type Storm } from '../features'
import type { World } from '../worlds'

/** The color of the clouds from north to south, and the latitude where each stripe ends. Much softer than on Jupiter. */
const CLOUDS: [to: number, color: string][] = [
  [72, '#cfa86a'], [66, '#b98f58'], [58, '#d9b67a'], [50, '#c9a066'], [42, '#e6c88c'], [30, '#d3aa6c'], [22, '#ecd29a'], [14, '#dcb679'],
  [6, '#f3dfae'], [-7, '#fbedc6'], [-14, '#ecd097'], [-22, '#d8b072'], [-30, '#eacb90'], [-42, '#cda265'], [-50, '#dfbc80'], [-60, '#bf955c'],
  [-90, '#a98352'],
]
const storm = (lat: number, lon: number, size: number, wide = 1): Storm => ({ ...spot(lat, lon, size), wide })

const NORTH = new Vector3(0, 1, 0)
/** From the pole to the corners of the hexagon, in degrees. Really about 13, a bit bigger here so that he can see its shape. */
const HEXAGON = 16
/** The storm in the middle of the hexagon, and the one at the other end. Both have an eye, like a hurricane. */
const ROSE = storm(89.9, 0, 2.6)
const SOUTH_EYE = storm(-89.9, 0, 7)
/** A giant white storm, with a tail that reaches far around the planet. */
const WHITE = storm(36, -100, 6.5, 1.5)
const TAIL = 150
/** An orange storm with arms. Its real one was full of lightning. */
const DRAGON = storm(-36, 60, 4.6, 1.7)
const DRAGON_ARMS = [
  { x: -8, y: 2.6, size: 2.3, wide: 2 },
  { x: 8.5, y: -2.4, size: 2.2, wide: 2.2 },
  { x: 5.5, y: 4.4, size: 1.7, wide: 1.8 },
]

/** 1 on the edge of the hexagon, less inside it. */
function inHexagon(d: Vector3): number {
  const away = MathUtils.radToDeg(d.angleTo(NORTH))
  const side = Math.PI / 3
  const turn = MathUtils.euclideanModulo(Math.atan2(d.z, d.x), side) - side / 2
  return (away * Math.cos(turn)) / (HEXAGON * Math.cos(side / 2))
}

function whiteStorm(d: Vector3): string | undefined {
  if (inStorm(d, WHITE) < 1) return '#ffffff'
  const lat = toLat(d)
  if (lat < 27 || lat > 45) return undefined
  // How far along the tail, from 0 at the storm to 1 at its end.
  const east = MathUtils.euclideanModulo(MathUtils.radToDeg(Math.atan2(-d.z, d.x)) - WHITE_LON, 360) / TAIL
  if (east > 1) return undefined
  const wide = 5.5 * (1 - east * 0.75) + fbm(d, 9, 2, 3.3) * 9
  return Math.abs(lat - 36 - Math.sin(east * 16) * 1.6) < wide ? (fbm(d, 14, 2, 8.1) > -0.05 ? '#fff9ea' : '#eed7a6') : undefined
}
const WHITE_LON = -100

function dragon(d: Vector3): string | undefined {
  if (inStorm(d, DRAGON) < 1) return '#d9682a'
  if (d.dot(DRAGON.at) < 0.95) return undefined
  const [x, y] = offset(d, DRAGON)
  return DRAGON_ARMS.some((arm) => Math.hypot((x - arm.x) / arm.wide, y - arm.y) < arm.size) ? '#e88a45' : undefined
}

export const saturn: World = {
  tilt: MathUtils.degToRad(-20),
  storms: [ROSE, SOUTH_EYE, WHITE, DRAGON],
  haze: 0.35,
  above: 0.42,
  wideRings: true,
  surface(d) {
    // Spinning fast makes it the flattest planet of all: a tenth shorter than it is wide.
    const height = -0.39 * d.y * d.y
    const rose = inStorm(d, ROSE)
    if (rose < 1) return { color: rose < 0.45 ? '#7a2412' : '#c4572a', height }
    const hexagon = inHexagon(d)
    if (hexagon < 0.86) return { color: hexagon < 0.5 ? '#8d6a46' : '#a5794a', height }
    if (hexagon < 1) return { color: '#fff0c4', height }
    if (hexagon < 1.1) return { color: '#7d5a38', height }
    const eye = inStorm(d, SOUTH_EYE)
    if (eye < 1) return { color: eye < 0.4 ? '#4a2c1a' : eye < 0.62 ? '#f7e3b4' : '#8d6238', height }
    if (eye < 1.35) return { color: '#f0d8a2', height }
    const here = whiteStorm(d) ?? dragon(d)
    if (here) return { color: here, height }
    const lat = toLat(d)
    return { color: CLOUDS.find(([to]) => lat >= to)![1], height }
  },
}
