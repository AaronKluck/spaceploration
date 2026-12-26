import { MathUtils } from 'three'
import { craterAt, fbm, scatterCraters, spot, within, type Spot } from '../features'
import type { World } from '../worlds'
import { FROM_BELOW, unseen } from './ground'

/** Places: https://en.wikipedia.org/wiki/Umbriel. The small ones are drawn bigger, so he can find them. */
const WUNDA = spot(-8, -86, 9)
const DOTS = [spot(-5, -49, 6.4), spot(-2, -29, 5.4)]
const WOKOLO = spot(-32, 4, 12.5)
const BIG = [WUNDA, ...DOTS, WOKOLO]
/** Alberich and Fin, which really are right beside each other. */
const PAIR = [spot(-33.6, 40, 5), spot(-40, 46, 4)]
/** Degrees between their edges. */
const apart = (a: Spot, b: Spot): number => MathUtils.radToDeg(a.at.angleTo(b.at)) - a.size - b.size
/** None of these touch, because he has to find the pair that does. */
const CRATERS = scatterCraters(240, 1.4, 5, 7.2).filter(
  (c, i, all) => [...BIG, ...PAIR].every((s) => apart(c, s) > 6) && all.slice(0, i).every((s) => apart(c, s) > 1),
)
/** Little craters that hit the big one later. */
const LATER = [spot(-36, -1, 1.7), spot(-27, 10, 1.4), spot(-34, 12, 1.2)]

export const umbriel: World = {
  tilt: 0,
  above: FROM_BELOW,
  surface(d) {
    const blank = unseen(d)
    if (blank) return blank
    const wobble = fbm(d, 4, 3, 91.9)
    const ring = within(d, WUNDA) + wobble * 0.12
    if (ring < 0.4) return { color: '#4b4846', height: -0.05 }
    if (ring < 0.74) return { color: '#ffffff', height: -0.03 }
    if (ring < 1) return { color: '#6f6a66', height: 0.03 }
    const dotted = craterAt(d, DOTS)
    if (dotted < 0.27) return { color: '#ffffff', height: 0.05 }
    if (dotted < 0.76) return { color: '#2f2c2c', height: -0.04 }
    if (dotted < 1) return { color: '#8a847e', height: 0.03 }
    const later = craterAt(d, LATER)
    if (later < 0.7) return { color: '#353231', height: -0.05 }
    const giant = within(d, WOKOLO) + wobble * 0.06
    if (giant < 0.8) return { color: '#474341', height: -0.05 }
    if (giant < 1) return { color: '#a39c94', height: 0.05 }
    const pair = craterAt(d, PAIR)
    if (pair < 0.72) return { color: '#3a3635', height: -0.04 }
    if (pair < 1) return { color: '#b0a89f', height: 0.045 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.7) return { color: '#454140', height: -0.025 }
    if (crater < 1) return { color: '#7d7771', height: 0.025 }
    return { color: wobble > 0.1 ? '#69645f' : wobble > -0.08 ? '#5e5955' : '#54504d', height: 0.005 }
  },
}
