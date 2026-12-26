import { MathUtils, type Vector3 } from 'three'
import { bump, craterAt, fbm, latLon, scatterCraters, spot, trench, trenchAt, within } from '../features'
import { RELIEF, type Surface, type World } from '../worlds'

/** How far it reaches along x, up, and along z. It is really even flatter: 224 by 160 by 127 miles. */
const REACH = { x: 1.12, y: 0.86, z: 0.8 }
/** The crater that takes up most of one side. */
const BITE = spot(5, -90, 36)
/** A round crater with a hill in the middle. */
const HELIOS = spot(38, 92, 15)
/** A long hill beside the giant crater: Bond-Lassell Dorsum. */
const RIDGE = trench(latLon(40, -132), latLon(40, -48), 4.2)
const HOLES = scatterCraters(700, 3, 8, 6.6).filter(({ at, size }) => within(at, HELIOS) > 1.25 && trenchAt(at, [RIDGE], 0) > 2.1 && Math.abs(within(at, BITE) - 0.92) > 0.16 && (size < 5 || within(at, BITE) > 1))

/** Long and flat like a potato, as a height on a ball. */
const potato = (d: Vector3): number => (1 / Math.hypot(d.x / REACH.x, d.y / REACH.y, d.z / REACH.z) - 1) / RELIEF

/** The overall shape: a lumpy potato with a bite out of one side. */
const shapeAt = (d: Vector3, bite: number): number =>
  potato(d) + fbm(d, 1.7, 2, 8.8) * 0.3 - 0.62 * (1 - MathUtils.smoothstep(bite, 0.62, 0.96)) + 0.14 * bump((bite - 1) / 0.1)

/** Things on top of that shape. */
function featureAt(d: Vector3, wobble: number): Surface | undefined {
  const helios = within(d, HELIOS) + wobble * 0.06
  if (helios < 0.24) return { color: '#ecd9c4', height: -0.16 + 0.17 * (1 - helios / 0.24) }
  if (helios < 0.8) return { color: '#6d4c38', height: -0.16 }
  if (helios < 1.05) return { color: '#f3e4d2', height: 0.06 }
  const ridge = trenchAt(d, [RIDGE], wobble * 0.7)
  if (ridge < 1) return { color: ridge < 0.4 ? '#fff3e4' : '#e6cdb4', height: 0.3 * (1 - ridge ** 2) }
  const hole = craterAt(d, HOLES)
  // Dark stuff collects at the bottom of the holes.
  if (hole < 0.4) return { color: '#38241a', height: -0.15 }
  if (hole < 0.72) return { color: '#93705a', height: -0.09 }
  if (hole < 1) return { color: '#efdcc6', height: 0.04 }
}

function colorAt(bite: number, wobble: number): string {
  if (bite < 0.68) return wobble > 0.05 ? '#a8836a' : '#98735b'
  if (bite < 0.9) return '#c09c80'
  if (bite < 1.06) return '#fbeedd'
  return wobble > 0.05 ? '#d9bb9e' : '#c7a68a'
}

export const hyperion: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 71.3)
    const bite = within(d, BITE) + wobble * 0.12
    const { color, height } = featureAt(d, wobble) ?? { color: colorAt(bite, wobble), height: 0.03 }
    return { color, height: height + shapeAt(d, bite) }
  },
}
