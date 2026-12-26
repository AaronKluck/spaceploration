import { MathUtils } from 'three'
import { fbm, inStorm, spot, stripes, toLat, within, type Storm } from '../features'
import type { World } from '../worlds'

const storm = (lat: number, lon: number, size: number, wide = 1): Storm => ({ ...spot(lat, lon, size), wide })
/** The biggest storm of 2014 was 32 degrees north: https://arxiv.org/abs/1501.01309 */
const BIG_STORM = storm(32, -20, 7, 1.9)
const SMALL_STORMS = [storm(27, 8, 2, 2), storm(38, -52, 2.4, 1.8)]
/** https://science.nasa.gov/missions/hubble/hubble-discovers-dark-cloud-in-the-atmosphere-of-uranus */
const DARK_SPOT = storm(27, 118, 5.4, 1.75)
/** Lights in the sky, near a magnetic pole. That is far from the end that the planet spins around. */
const LIGHTS = spot(-24, 42, 13)

/** Almost all one color, so the few things there are stand out. Colors as in the true-color study: https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look */
export const uranus: World = {
  // It really lies on its side, by 98 degrees.
  tilt: MathUtils.degToRad(-98),
  lean: -0.75,
  haze: 0.22,
  storms: [BIG_STORM, DARK_SPOT],
  rings: [
    // The inner rings are only a few kilometers wide, so here they are much wider. Distances: https://en.wikipedia.org/wiki/Rings_of_Uranus
    { far: 1.65, wide: 0.012, color: '#6d7480' },
    { far: 1.75, wide: 0.014, color: '#7a818d' },
    { far: 1.79, wide: 0.012, color: '#6d7480' },
    { far: 1.86, wide: 0.014, color: '#7a818d' },
    { far: 1.9, wide: 0.012, color: '#6d7480' },
    { far: 2.0, wide: 0.034, color: '#aab2be' },
  ],
  surface(d) {
    const height = -0.09 * d.y * d.y
    const wobble = fbm(d, 5, 3, 41.3)
    const big = inStorm(d, BIG_STORM) + wobble * 0.9
    if (big < 1) return { color: big < 0.6 ? '#ffffff' : '#ecfbfb', height }
    if (SMALL_STORMS.some((s) => inStorm(d, s) + wobble < 1)) return { color: '#f2ffff', height }
    const dark = inStorm(d, DARK_SPOT)
    if (dark < 1) return { color: dark < 0.7 ? '#2f6f8c' : '#4d8fa8', height }
    // A real dark spot often has bright clouds beside it.
    if (dark < 1.35 && toLat(d) > 28) return { color: '#e6fbfa', height }
    const lights = within(d, LIGHTS) + wobble * 0.5
    if (lights < 0.32) return { color: '#fdf0ff', height }
    if (lights < 1 && stripes(d, LIGHTS, 9, -0.35 + lights * 0.7)) return { color: lights < 0.65 ? '#e7a6ff' : '#b79cf5', height }
    const lat = toLat(d)
    if (lat > 57) return { color: '#f4ffff', height }
    if (lat > 50) return { color: '#d3f1f0', height }
    // A darker lane around the cap.
    if (lat > 44) return { color: '#7fc3cd', height }
    return { color: lat > 20 ? '#a5dde2' : lat > -12 ? '#97d5dd' : lat > -45 ? '#8fced8' : '#84c4d0', height }
  },
}
