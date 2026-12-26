import { craterAt, fbm, offset, scatterCraters, spot, stripes, within } from '../features'
import type { World } from '../worlds'
import { canyon, FROM_BELOW, inCanyons, unseen } from './ground'

/** Middles and lengths: https://en.wikipedia.org/wiki/Ariel_(moon). Which way each one runs is only close. */
const KACHINA = [canyon(-12, -138, -48, -78, 4)]
const CANYONS = [
  canyon(-38, -52, -16, -15, 3.2),
  canyon(-34, -30, -20, 5, 3),
  canyon(-4, 24, -30, 46, 3),
  canyon(-66, -8, -34, -5, 2.8),
]
/** Wide valleys with a smooth floor, and a thin line down the middle. */
const ROADS = [canyon(-18, -38, -14, 0, 5.4), canyon(-15, -4, -7, 27, 5.4)]
const LAICA = spot(-24, 62, 3)
const YANGOOR = spot(-68, -80, 7)
const DOMOVOY = spot(-71, -20, 4.4)
const CRATERS = [
  DOMOVOY,
  ...scatterCraters(190, 1.1, 3.2, 2.9).filter((c) => c.at.angleTo(LAICA.at) > 0.24 && c.at.angleTo(YANGOOR.at) > 0.26 && inCanyons(c.at, [...KACHINA, ...CANYONS, ...ROADS], 0) > 1.5),
]

export const ariel: World = {
  tilt: 0,
  above: FROM_BELOW,
  surface(d) {
    const blank = unseen(d)
    if (blank) return blank
    const wobble = fbm(d, 4, 3, 37.3)
    const splash = within(d, LAICA)
    if (splash < 0.6) return { color: '#ffffff', height: -0.02 }
    if (splash < 1) return { color: '#ffffff', height: 0.03 }
    if (splash < 1.6 + wobble || (splash < 4.2 && stripes(d, LAICA, 10, splash * 0.2))) return { color: '#ffffff', height: 0.01 }
    const squished = within(d, YANGOOR) + wobble * 0.08
    const side = offset(d, YANGOOR)[0]
    // The ground moved, and its folds cover half of the crater.
    if (squished < 1.35 && side > 0.6) {
      const fold = Math.sin(side * 2.3 + wobble * 5) > 0
      return { color: fold ? '#f3eee6' : '#8f857a', height: fold ? 0.03 : -0.02 }
    }
    if (squished < 0.72) return { color: '#8f857a', height: -0.04 }
    if (squished < 1) return { color: '#ffffff', height: 0.045 }
    const road = inCanyons(d, ROADS, wobble)
    if (road < 0.13) return { color: '#5f564f', height: -0.05 }
    if (road < 0.72) return { color: '#ddd3c4', height: -0.035 }
    if (road < 1) return { color: '#7f746a', height: -0.01 }
    const giant = inCanyons(d, KACHINA, wobble)
    if (giant < 0.5) return { color: '#574f4a', height: -0.08 }
    if (giant < 1) return { color: '#867b71', height: -0.04 }
    const crack = inCanyons(d, CANYONS, wobble)
    if (crack < 0.5) return { color: '#8b8076', height: -0.05 }
    if (crack < 1) return { color: '#a89d91', height: -0.02 }
    if (Math.min(road, giant, crack) < 1.25) return { color: '#f3eee6', height: 0.025 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.7) return { color: '#aaa197', height: -0.02 }
    if (crater < 1) return { color: '#f3eee6', height: 0.025 }
    return { color: wobble > 0.1 ? '#e2dbd0' : wobble > -0.08 ? '#d3cbbf' : '#c4bbae', height: 0.005 }
  },
}
