import { craterAt, fbm, scatterCraters, toLat, toLon } from '../features'
import type { World } from '../worlds'

const CRATERS = scatterCraters(110, 2, 7, 6.1)

/** Pluto's biggest moon: gray, with a red cap and a belt of canyons. */
export const charon: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 3, 44.3)
    const lat = toLat(d)
    if (lat > 66 + wobble * 26) return { color: lat > 76 + wobble * 20 ? '#7a3a28' : '#99614c', height: 0.005 }
    const canyon = lat - 12 - Math.sin((toLon(d) * Math.PI) / 60) * 5 + wobble * 12
    if (Math.abs(canyon) < 2.6) return { color: '#4d4a4c', height: -0.07 }
    if (Math.abs(canyon) < 4.6) return { color: '#d8d5d2', height: 0.03 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.72) return { color: '#7f7b7a', height: -0.03 }
    if (crater < 1) return { color: '#d5d1cd', height: 0.03 }
    // The ground south of the canyons is smoother and a bit darker.
    if (canyon < 0) return { color: wobble > 0.06 ? '#a39e9b' : '#938e8c', height: 0 }
    return { color: wobble > 0.06 ? '#c3bebb' : '#afaaa7', height: 0.01 }
  },
}
