import type { Vector3 } from 'three'
import { craterAt, fbm, offset, scatterCraters, spot, within, type Spot } from '../features'
import type { Surface, World } from '../worlds'
import { acrossCanyon, canyon, FROM_BELOW, unseen } from './ground'

/** Places and sizes: https://en.wikipedia.org/wiki/Miranda_(moon). The two ovals are a bit smaller here, so that all three patches fit. */
const ARDEN = spot(-29, 74, 30)
const ELSINORE = spot(-25, -103, 29)
const INVERNESS = spot(-67, -34, 21)
const VERONA = canyon(-34, -15, -4, -9, 6)
const PATCHES = [ARDEN, ELSINORE, INVERNESS]
const CRATERS = [
  spot(-44, -7, 3),
  spot(-35, -158, 3.4),
  spot(-73, -124, 2.6),
  spot(-33, -30, 3.2),
  ...scatterCraters(170, 1.2, 4.4, 6.1).filter((c) => PATCHES.every((s) => within(c.at, s) > 1.12) && Math.abs(acrossCanyon(c.at, VERONA, 0)) > 1.8),
]

/** Like `within`, for a patch with square corners. */
function inPatch(d: Vector3, s: Spot): number {
  if (d.dot(s.at) < 0.7) return 9
  const [x, y] = offset(d, s)
  return ((x / s.size) ** 4 + (y / s.size) ** 4) ** 0.25
}

/** Stripes that go around and around, like the lanes of a race track. */
function track(r: number, dark: string, light: string): Surface {
  const lane = Math.sin(r * 34) > 0
  if (r < 0.3) return { color: '#a9adb5', height: -0.01 }
  return { color: lane ? light : dark, height: lane ? 0.02 : -0.02 }
}

/** The bright corner in the middle of Inverness, like a check mark. */
function onCheck(d: Vector3): boolean {
  const [x, y] = offset(d, INVERNESS)
  const [short, long] = [y + 7 - (x + 5) * -1.15, y + 7 - (x + 5) * 1.05]
  if (x < -5) return x > -13 && Math.abs(short) < 4
  return x < 11 && Math.abs(long) < 4
}

export const miranda: World = {
  tilt: 0,
  above: FROM_BELOW,
  surface(d) {
    const blank = unseen(d)
    if (blank) return blank
    const wobble = fbm(d, 4, 3, 83.7)
    const step = acrossCanyon(d, VERONA, wobble)
    // The ground drops off a giant cliff of bright ice.
    if (Math.abs(step) < 0.16) return { color: '#3b4049', height: 0.02 }
    if (step > 0 && step < 1) return { color: step < 0.45 ? '#ffffff' : '#dfe3e8', height: 0.17 * (1 - step) + 0.02 }
    if (step < 0 && step > -0.7) return { color: '#868b95', height: -0.05 * (1 + step / 0.7) }
    const inverness = inPatch(d, INVERNESS) + wobble * 0.06
    if (inverness < 1) {
      if (onCheck(d)) return { color: '#ffffff', height: 0.02 }
      const [x, y] = offset(d, INVERNESS)
      return { color: Math.sin((x > -5 ? x - y : -x - y) * 1.1) > 0 ? '#7c818b' : '#666b76', height: -0.015 }
    }
    const arden = inPatch(d, ARDEN) + wobble * 0.05
    if (arden < 1) return track(arden, '#686d78', '#c9cdd4')
    const elsinore = inPatch(d, ELSINORE) + wobble * 0.05
    if (elsinore < 1) return track(elsinore, '#757a84', '#d6d9de')
    if (Math.min(arden, elsinore, inverness) < 1.05) return { color: '#4f545e', height: -0.03 }
    const crater = craterAt(d, CRATERS)
    if (crater < 0.7) return { color: '#9094a0', height: -0.03 }
    if (crater < 1) return { color: '#eceef1', height: 0.03 }
    return { color: wobble > 0.1 ? '#cfd2d7' : wobble > -0.08 ? '#bcc0c7' : '#adb1ba', height: 0.01 + wobble * 0.04 }
  },
}
