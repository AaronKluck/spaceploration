import { MathUtils, Vector3 } from 'three'
import { craterAt, fbm, offset, scatterCraters, spot, stripes, toLat, within } from '../features'
import type { World } from '../worlds'

/** Old, dark ground. The first one is Galileo Regio. */
const OLD_GROUND = [spot(36, -138, 25), spot(-28, 142, 19), spot(-4, 78, 14), spot(-45, -80, 17), spot(18, 8, 9)]
/** Where the ice was pulled into long grooves, and which way they run. */
const GROOVES = [
  { ...spot(-14, 41, 17), turn: 0.5 },
  { ...spot(3, -98, 16), turn: -0.9 },
  { ...spot(-22, -165, 16), turn: 1.1 },
]
const TROS = spot(11, -27, 4)
const ICY_CRATERS = scatterCraters(120, 1.4, 4.2, 9.4).filter((c) => [TROS, ...GROOVES].every((s) => c.at.angleTo(s.at) > MathUtils.degToRad(s.size + 5)))

/** True on every other groove. Each patch has its own direction. */
function onGroove(d: Vector3, wobble: number): boolean | undefined {
  const patch = GROOVES.find((s) => within(d, s) + wobble * 0.6 < 1)
  if (!patch) return undefined
  const [x, y] = offset(d, patch)
  return Math.sin((x * Math.sin(patch.turn) + y * Math.cos(patch.turn) + wobble * 3) * 2.1) > 0
}

export const ganymede: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 53.1)
    if (Math.abs(toLat(d)) > 66 + wobble * 22) return { color: wobble > 0.05 ? '#ffffff' : '#e4eef5', height: 0.01 }
    const splash = within(d, TROS)
    if (splash < 0.7) return { color: '#ffffff', height: -0.02 }
    if (splash < 1) return { color: '#ffffff', height: 0.03 }
    if (splash < 2 + wobble || (splash < 6 && stripes(d, TROS, 11, 0.15 + splash * 0.13))) return { color: '#f3f7f9', height: 0.005 }
    const old = OLD_GROUND.some((s) => within(d, s) + wobble * 0.5 < 1)
    const crater = craterAt(d, ICY_CRATERS)
    if (crater < 0.7) return { color: old ? '#4b4038' : '#8d8478', height: -0.02 }
    if (crater < 1) return { color: old ? '#93877a' : '#e2ddd2', height: 0.02 }
    if (old) return { color: wobble > 0.08 ? '#6d6055' : '#5a4e45', height: 0 }
    const groove = onGroove(d, wobble)
    if (groove !== undefined) return { color: groove ? '#ded8cc' : '#8f8474', height: groove ? 0.015 : -0.015 }
    return { color: wobble > 0.1 ? '#c0b6a7' : wobble > -0.08 ? '#ab9f90' : '#998d7f', height: 0.005 }
  },
}
