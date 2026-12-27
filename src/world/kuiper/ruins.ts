import { MathUtils, Vector3 } from 'three'
import { craterAt, fbm, scatterCraters, spot, within } from '../features'
import type { Surface, World } from '../worlds'

/** Where the giant gate stands on the made-up icy world, in degrees. The gate itself is in gate.ts. */
export const GATE = { lat: 10, lon: 20 }

/** The dark stones under the gate, and the flat ice around them. */
const STONES = spot(GATE.lat, GATE.lon, 11)
const PLAIN = spot(GATE.lat, GATE.lon, 15)
const CRATERS = scatterCraters(80, 1.8, 6.5, 3.4).filter((c) => within(c.at, PLAIN) > 1.1)

/** 0 in the middle of the closest crack in the ice, and about 1 where it ends. */
function crack(d: Vector3, wobble: number): number {
  const one = Math.abs(fbm(d, 1.5, 2, 12.3) + wobble * 0.06)
  const other = Math.abs(fbm(d, 1.9, 2, 47.1) - wobble * 0.05)
  return Math.min(one, other) / 0.015
}

/** Everything about this world is made up. Real worlds out there are icy too, but many of them are dark red. */
export const ruins: World = {
  tilt: 0,
  gate: true,
  surface(d): Surface {
    const wobble = fbm(d, 4, 3, 21.9)
    const gate = within(d, STONES)
    if (gate < 1) return { color: gate > 0.9 ? '#5d6c93' : '#7f90b4', height: 0.004 }
    const split = within(d, PLAIN) < 0.92 ? 9 : crack(d, wobble)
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
