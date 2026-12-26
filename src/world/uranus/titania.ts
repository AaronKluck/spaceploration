import { craterAt, fbm, scatterCraters, spot, stripes, within } from '../features'
import type { World } from '../worlds'
import { acrossCanyon, canyon, FROM_BELOW, inCanyons, unseen } from './ground'

/** Middles and lengths: https://en.wikipedia.org/wiki/Titania_(moon). Which way the canyons run is only close. */
const MESSINA = [canyon(10, -42, -33, -25, 5), canyon(-33, -25, -62, 32, 4.4)]
const BELMONT = [canyon(8, 27, -26, 38, 3.4)]
const ROUSSILLON = canyon(2, 16, -40, 27, 6)
const GERTRUDE = spot(-16, -75, 13)
const URSULA = spot(-14, 49, 5.4)
const CRATERS = [
  spot(-55, -74, 3.6),
  ...scatterCraters(230, 1.2, 4, 4.7).filter(
    (c) =>
      c.at.angleTo(GERTRUDE.at) > 0.32 &&
      c.at.angleTo(URSULA.at) > 0.28 &&
      inCanyons(c.at, [...MESSINA, ...BELMONT], 0) > 1.6 &&
      Math.abs(acrossCanyon(c.at, ROUSSILLON, 0)) > 1.6,
  ),
]

export const titania: World = {
  tilt: 0,
  above: FROM_BELOW,
  surface(d) {
    const blank = unseen(d)
    if (blank) return blank
    const wobble = fbm(d, 4, 3, 59.3)
    const splash = within(d, URSULA)
    if (splash < 0.22) return { color: '#4d4341', height: -0.05 }
    if (splash < 0.74) return { color: '#a99a90', height: -0.03 }
    if (splash < 1) return { color: '#fffaf4', height: 0.035 }
    const canyons = inCanyons(d, MESSINA, wobble)
    if (canyons < 0.5) return { color: '#4f4441', height: -0.09 }
    // The walls that face the Sun may have frost on them.
    if (canyons < 1) return { color: '#efe6dd', height: -0.03 }
    const crack = inCanyons(d, BELMONT, wobble)
    if (crack < 0.55) return { color: '#5b4e4a', height: -0.06 }
    if (crack < 1) return { color: '#d8cbc0', height: -0.02 }
    if (splash < 4 && stripes(d, URSULA, 11, 0.1 + splash * 0.18)) return { color: '#fffaf4', height: 0.012 }
    const giant = within(d, GERTRUDE) + wobble * 0.05
    if (giant < 0.27) return { color: '#fbf3ea', height: 0.12 * (1 - giant / 0.27) + 0.01 }
    if (giant < 0.8) return { color: '#7d706a', height: -0.05 }
    if (giant < 1) return { color: '#e9ddd2', height: 0.05 }
    const step = acrossCanyon(d, ROUSSILLON, wobble)
    if (Math.abs(step) < 0.14) return { color: '#4f4441', height: 0.01 }
    if (step > 0 && step < 1) return { color: step < 0.42 ? '#fff6ec' : '#c9bbb0', height: 0.1 * (1 - step) + 0.01 }
    if (step < 0 && step > -0.5) return { color: '#8b7d75', height: -0.03 * (1 + step / 0.5) }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.7) return { color: '#887a72', height: -0.025 }
    if (crater < 1) return { color: '#d6c9be', height: 0.025 }
    return { color: wobble > 0.1 ? '#b8aaa0' : wobble > -0.08 ? '#a99b92' : '#9b8d85', height: 0.005 }
  },
}
