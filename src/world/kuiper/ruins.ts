import { MathUtils, Vector3 } from 'three'
import { craterAt, fbm, scatterCraters, spot, toLat, toLon, within } from '../features'
import type { Surface, World } from '../worlds'

/** Where things are on the made-up icy world. The things themselves are in ruinsBuilt.ts. All in degrees. */
export const GATE = { lat: 10, lon: 20 }
export const GARDEN = { lat: -34, lon: 104, size: 11 }
export const STAIRS = { lat: 38, lon: -122 }
export const LAMPS = { lat: -6, from: 172, to: 212 }
/** A giant curl that somebody drew in the ice, like the real giant drawings in the desert in Peru. */
export const SPIRAL = { lat: -26, lon: -62, size: 19, turns: 3 }

const PLAIN = [spot(GATE.lat, GATE.lon, 21), spot(GARDEN.lat, GARDEN.lon, 15), spot(STAIRS.lat, STAIRS.lon, 14), spot(SPIRAL.lat, SPIRAL.lon, 23), spot(LAMPS.lat, LAMPS.from, 9), spot(LAMPS.lat, 192, 15), spot(LAMPS.lat, LAMPS.to, 9)]
const GARDEN_AT = spot(GARDEN.lat, GARDEN.lon, GARDEN.size)
const [GATE_AT] = PLAIN
const SPIRAL_AT = PLAIN[3]
const CRATERS = scatterCraters(80, 1.8, 6.5, 3.4).filter((c) => PLAIN.every((s) => within(c.at, s) > 1.1))

/** 0 in the middle of the closest crack in the ice, and about 1 where it ends. */
function crack(d: Vector3, wobble: number): number {
  const one = Math.abs(fbm(d, 1.5, 2, 12.3) + wobble * 0.06)
  const other = Math.abs(fbm(d, 1.9, 2, 47.1) - wobble * 0.05)
  return Math.min(one, other) / 0.015
}

/** The road beside the lamps, a bit longer than the row. */
function onRoad(d: Vector3): boolean {
  const lon = MathUtils.euclideanModulo(toLon(d), 360)
  return lon > LAMPS.from - 5 && lon < LAMPS.to + 5 && Math.abs(toLat(d) - LAMPS.lat) < 2
}

const smoothed = (d: Vector3): boolean => PLAIN.some((s) => within(d, s) < 0.92)

/** Everything about this world is made up. Real worlds out there are icy too, but many of them are dark red. */
export const ruins: World = {
  tilt: 0,
  built: true,
  surface(d): Surface {
    const wobble = fbm(d, 4, 3, 21.9)
    // Flat, dark stones around the gate and under the garden.
    const gate = within(d, GATE_AT)
    if (gate < 0.74) return { color: gate > 0.66 || Math.abs(gate - 0.36) < 0.02 ? '#5d6c93' : '#7f90b4', height: 0.004 }
    if (within(d, GARDEN_AT) < 1.12) return { color: '#8fb0b4', height: 0.004 }
    if (within(d, SPIRAL_AT) < 0.96) return { color: wobble > 0.05 ? '#a9d8fa' : '#8cc6f2', height: 0.004 }
    if (onRoad(d)) return { color: '#4d4778', height: 0.004 }
    const split = smoothed(d) ? 9 : crack(d, wobble)
    if (split < 0.55) return { color: '#3fdcf2', height: -0.006 }
    if (split < 1.15) return { color: '#6cc4e6', height: -0.003 }
    if (split < 1.7) return { color: '#e6f6ff', height: 0.006 }
    const hole = craterAt(d, CRATERS)
    if (hole < 0.72) return { color: '#6f9cc4', height: -0.03 }
    if (hole < 1) return { color: '#f0f9ff', height: 0.03 }
    const deep = MathUtils.clamp(wobble * 2.2 + 0.5, 0, 1)
    return { color: deep > 0.72 ? '#c2e6ff' : deep > 0.35 ? '#93ccf7' : '#6eb0ea', height: 0.012 + wobble * 0.05 }
  },
}
