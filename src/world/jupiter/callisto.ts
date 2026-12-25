import type { Vector3 } from 'three'
import { craterAt, fbm, offset, scatterCraters, spot, within } from '../features'
import type { World } from '../worlds'

const VALHALLA = spot(15, -56, 34)
const VALHALLA_RINGS = [0.36, 0.47, 0.58, 0.69, 0.8, 0.9, 1]
const DOH = spot(30, -142, 8)
const SPIKES = spot(-10, -146, 10)
/** Craters in a row, from a comet that may have come apart. */
const CHAIN = Array.from({ length: 9 }, (_, i) => spot(66 + Math.sin(i * 0.4) * 1.5, -90 + i * 10, 2 + (i % 3) * 0.25))
const CALLISTO_CRATERS = [
  ...CHAIN,
  ...scatterCraters(330, 1.3, 4.6, 3.3).filter(
    (c) => within(c.at, VALHALLA) > 0.4 && within(c.at, DOH) > 1.7 && within(c.at, SPIKES) > 1.2 && CHAIN.every((s) => c.at.angleTo(s.at) > 0.1),
  ),
]

/** Pointy hills of ice, close together. 1 at the tip of the nearest one, and 0 beside it. */
function spikeAt(d: Vector3): number {
  const [x, y] = offset(d, SPIKES).map((n) => n / 2.6)
  const [i, j] = [Math.round(x), Math.round(y)]
  const n = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1
  return Math.max(0, 1 - Math.hypot(x - i - (n - 0.5) * 0.3, y - j - (((n * 7) % 1) - 0.5) * 0.3) / 0.46)
}

export const callisto: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 67.9)
    const doh = within(d, DOH)
    if (doh < 0.48) return { color: '#f1ede2', height: 0.1 * (1 - (doh / 0.48) ** 2) + 0.01 }
    if (doh < 0.8) return { color: '#4a443f', height: -0.03 }
    if (doh < 1) return { color: '#d9d2c4', height: 0.04 }
    if (within(d, SPIKES) + wobble * 0.3 < 1) {
      const spike = spikeAt(d)
      return { color: spike > 0.35 ? '#ffffff' : spike > 0 ? '#b9b2a6' : '#3a3531', height: spike * 0.16 }
    }
    const rings = within(d, VALHALLA) + wobble * 0.05
    if (rings < 0.24) return { color: '#efe8d9', height: 0 }
    const crater = craterAt(d, CALLISTO_CRATERS)
    if (crater < 0.65) return { color: '#3d3834', height: -0.03 }
    if (crater < 1) return { color: wobble > 0 ? '#e9e4d8' : '#b7afa2', height: 0.025 }
    if (VALHALLA_RINGS.some((r) => Math.abs(rings - r) < 0.022)) return { color: '#d5ccbb', height: 0.02 }
    if (rings < 1) return { color: rings < 0.36 ? '#a59b8b' : '#746a60', height: 0 }
    return { color: wobble > 0.1 ? '#6f665d' : '#5c544d', height: 0.005 }
  },
}
