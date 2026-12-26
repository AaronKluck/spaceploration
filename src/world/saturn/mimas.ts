import { MathUtils } from 'three'
import { bump, craterAt, fbm, latLon, scatterCraters, spot, trench, trenchAt, within } from '../features'
import type { World } from '../worlds'

/** So big that the crash almost broke the moon: 80 miles across, on a world of 246. */
const HERSCHEL = spot(-1.4, -112, 19)
/** The other side of the moon from Herschel, where the ground is cracked. */
const SHAKEN = spot(1.4, 68, 30)
const CRACKS = [
  trench(latLon(17, 44), latLon(12, 90), 1.3),
  trench(latLon(4, 42), latLon(-2, 94), 1.6),
  trench(latLon(-12, 46), latLon(-15, 86), 1.2),
]
/** Tintagil: craters in a row. */
const CHAIN = Array.from({ length: 7 }, (_, i) => spot(-46.5 - i * 1.5, -178 + i * 6.8, 2.7))
/** Gwynevere and Launcelot, which touch each other. */
const PAIR = [spot(-17.6, 36.3, 6.1), spot(-9.5, 31.5, 4.4)]
const CRATERS = [
  ...CHAIN,
  ...PAIR,
  ...scatterCraters(420, 1.4, 6, 5.7).filter(
    ({ at }) => within(at, HERSCHEL) > 1.35 && within(at, SHAKEN) > 0.85 && CHAIN.every((s) => within(at, s) > 4) && PAIR.every((s) => within(at, s) > 2.4),
  ),
]

export const mimas: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 31.4)
    const giant = within(d, HERSCHEL) + wobble * 0.05
    if (giant < 0.2) return { color: giant < 0.09 ? '#ffffff' : '#dfe3ea', height: -0.13 + 0.26 * (1 - giant / 0.2) }
    if (giant < 0.8) return { color: wobble > 0.05 ? '#8f97a6' : '#828b9b', height: -0.13 }
    if (giant < 1.12) return { color: giant < 0.94 ? '#b4bbc7' : '#f3f5f8', height: MathUtils.lerp(-0.13, 0.12, MathUtils.smoothstep(giant, 0.8, 1)) }
    const splash = 0.05 * bump((giant - 1.12) / 0.3)
    const crack = trenchAt(d, CRACKS, wobble)
    if (crack < 1) return { color: '#5f6879', height: -0.07 }
    if (crack < 1.6) return { color: '#f0f2f6', height: 0.03 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.72) return { color: '#949dac', height: splash - 0.045 }
    if (crater < 1) return { color: '#eceff4', height: splash + 0.035 }
    return { color: wobble > 0.1 ? '#d3d7de' : wobble < -0.12 ? '#b3bac6' : '#c4c9d2', height: splash + 0.01 }
  },
}
