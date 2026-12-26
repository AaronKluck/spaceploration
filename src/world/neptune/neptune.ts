import { MathUtils, type Vector3 } from 'three'
import { fbm, inStorm, offset, spot, toLat, type Storm } from '../features'
import type { World } from '../worlds'

const storm = (lat: number, lon: number, size: number, wide = 1): Storm => ({ ...spot(lat, lon, size), wide })

/** As Voyager 2 saw it in 1989: https://science.nasa.gov/photojournal/neptune-scooter */
const DARK_SPOT = storm(-20, 30, 8.5, 1.9)
/** The small dark storm with white clouds in its middle. */
const EYE = storm(-54, -70, 5.6, 1.7)
const SCOOTER = storm(-42, 112, 3, 1.9)
/** Long, thin clouds, high above the rest: https://science.nasa.gov/photojournal/neptune-clouds-showing-vertical-relief */
const STREAKS = spot(29, -122, 15)
const STREAK_ROWS = [-6.2, -2.4, 1.6, 5.4]
const WISPS = [storm(-68, 40, 1.6, 5), storm(8, 150, 1.1, 5), storm(-32, -150, 1.2, 4.5), storm(44, 20, 1.1, 6)]

/** White clouds hang on to the south edge of the big storm, and a few to its north. */
function besideStorm(d: Vector3, wobble: number): boolean {
  if (d.dot(DARK_SPOT.at) < 0.85) return false
  const [east, north] = offset(d, DARK_SPOT)
  const edge = Math.hypot(east / (DARK_SPOT.size * DARK_SPOT.wide), north / DARK_SPOT.size)
  const south = north < -2.5 && Math.abs(east + 1) < 12 && edge > 0.97 && edge < 1.27 + wobble
  const top = north > 3 && east > 1 && east < 13 && edge > 1.02 && edge < 1.14 + wobble
  return south || top
}

/** 1 on a high cloud, and -1 on the shadow beside it. */
function onStreaks(d: Vector3, wobble: number): number {
  if (d.dot(STREAKS.at) < 0.9) return 0
  const [east, north] = offset(d, STREAKS)
  for (const [i, row] of STREAK_ROWS.entries()) {
    const reach = 15 - Math.abs(row) * 0.8 - (i % 2) * 2
    const x = (east + (i % 2) * 3) / reach
    if (Math.abs(x) > 1) continue
    const wide = 0.95 * Math.sqrt(1 - x * x)
    const y = north - row - x * 1.2 - wobble * 2
    if (Math.abs(y) < wide) return 1
    if (y < 0 && y > -wide - 0.9) return -1
  }
  return 0
}

/** Only a bit bluer than Uranus, so its dark storms and white clouds make it stand out: https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look */
export const neptune: World = {
  tilt: MathUtils.degToRad(-28),
  haze: 0.3,
  storms: [DARK_SPOT, EYE],
  surface(d) {
    const height = -0.07 * d.y * d.y
    const wobble = fbm(d, 9, 3, 23.7)
    if (besideStorm(d, wobble * 0.5)) return { color: '#ffffff', height }
    const dark = inStorm(d, DARK_SPOT)
    if (dark < 1) return { color: dark < 0.62 ? '#1f4c86' : '#2f679f', height }
    if (dark < 1.12) return { color: '#5f9ccb', height }
    const eye = inStorm(d, EYE)
    if (eye < 0.42 + wobble * 0.5) return { color: '#ffffff', height }
    if (eye < 1) return { color: eye < 0.8 ? '#234f88' : '#3a73a8', height }
    if (inStorm(d, SCOOTER) + wobble * 1.4 < 1) return { color: '#ffffff', height }
    const streak = onStreaks(d, wobble)
    if (streak) return { color: streak > 0 ? '#ffffff' : '#3f7db2', height }
    if (WISPS.some((s) => inStorm(d, s) + wobble * 1.6 < 1)) return { color: '#e3f3fb', height }
    const lat = toLat(d) + wobble * 5
    if (lat > 62) return { color: '#96cbf0', height }
    if (lat > 40) return { color: '#68aee2', height }
    if (lat > 14) return { color: '#7dbdec', height }
    if (lat > -8) return { color: '#90caf2', height }
    if (lat > -34) return { color: '#6db3e8', height }
    if (lat > -48) return { color: '#5ba2da', height }
    if (lat > -66) return { color: '#4a8fc9', height }
    return { color: '#78b8e6', height }
  },
}
