import { craterAt, fbm, scatterCraters, spot, stripes, within } from '../features'
import type { World } from '../worlds'
import { canyon, FROM_BELOW, inCanyons, unseen } from './ground'

/** Places: https://en.wikipedia.org/wiki/Oberon_(moon) */
const HAMLET = spot(-46, 44, 8.6)
const OTHELLO = spot(-66, 43, 5)
const MACBETH = spot(-58, 112, 8.4)
/** Craters with something very dark on the floor. */
const DARK_CRATERS = [HAMLET, OTHELLO, MACBETH, spot(-5, 31.5, 4.6), spot(-22, 19, 4.6), spot(-29, 89, 5.8)]
const SPLASHES = [HAMLET, MACBETH, OTHELLO]
const MOMMUR = [canyon(3, -52, -34, -18, 4.2)]
/** It stood out on the edge of the picture, so exactly where it is on this side is our guess. */
const MOUNTAIN = spot(-28, -112, 5.6)
const CRATERS = scatterCraters(260, 1.3, 4, 5.9).filter(
  (c) => c.at.angleTo(MOUNTAIN.at) > 0.26 && DARK_CRATERS.every((s) => c.at.angleTo(s.at) > ((s.size + 5) * Math.PI) / 180) && inCanyons(c.at, MOMMUR, 0) > 1.6,
)

export const oberon: World = {
  tilt: 0,
  above: FROM_BELOW,
  surface(d) {
    const blank = unseen(d)
    if (blank) return blank
    const wobble = fbm(d, 4, 3, 47.7)
    const mountain = within(d, MOUNTAIN) + wobble * 0.2
    if (mountain < 1) return { color: mountain < 0.45 ? '#fff6ec' : stripesOf(wobble), height: 0.3 * (1 - mountain) + 0.01 }
    if (mountain < 1.5) return { color: '#6a4f45', height: -0.02 }
    const dark = craterAt(d, DARK_CRATERS)
    if (dark < 0.7 + wobble * 0.3) return { color: '#241b1a', height: -0.035 }
    if (dark < 1) return { color: '#e6d2c2', height: 0.035 }
    const splash = SPLASHES.find((s) => within(d, s) < 3)
    if (splash && stripes(d, splash, 11, within(d, splash) * 0.28 - 0.1)) return { color: '#f0dfd0', height: 0.012 }
    const crack = inCanyons(d, MOMMUR, wobble)
    if (crack < 0.55) return { color: '#4a342e', height: -0.07 }
    if (crack < 1) return { color: '#caae9c', height: -0.02 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.7) return { color: '#7a5d52', height: -0.025 }
    if (crater < 1) return { color: '#c9ad9b', height: 0.025 }
    return { color: wobble > 0.1 ? '#ab8b7b' : wobble > -0.08 ? '#9b7c6d' : '#8b6d60', height: 0.005 }
  },
}

const stripesOf = (wobble: number): string => (wobble > 0 ? '#d9c0ae' : '#b99683')
