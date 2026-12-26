import { Group, Object3D, Vector3 } from 'three'
import { isMoon, places, type PlaceId } from '../content/places'
import type { Line } from '../narration/narrator'
import { paint, solid } from '../world/paint'
import { isPrepared, planet } from '../world/planets'
import { plutoMoonAt } from '../world/pluto/moons'
import { HEART } from '../world/pluto/pluto'
import { boulder } from '../world/terrain'
import { latLon } from '../world/worlds'

export type BodyId = 'sun' | 'earth' | 'belt' | 'ruins' | PlaceId

/** One astronomical unit (Earth to the Sun) in the real view. Everything there is true to scale. */
export const AU = 8
export const SUN_X = -6.5
export const MARS_AU = 1.524
export const JUPITER_AU = 5.203
export const SATURN_AU = 9.54
export const URANUS_AU = 19.19
export const NEPTUNE_AU = 30.07
/** Pluto's path is not a perfect circle. This is in the middle. */
export const PLUTO_AU = 39.48
export const VENUS_AU = 0.723
export const MERCURY_AU = 0.387
/** Most asteroids are between these two distances from the Sun. */
export const BELT_AU = { from: 2.1, to: 3.3 }
/** Turns real kilometers into map distance. */
export const real = (km: number): number => (km * AU) / 149_597_871
export const MOON_DISTANCE = real(384_400)
export const EARTH_REAL = new Vector3(SUN_X + AU, 0, 0)

export interface Body {
  id: BodyId
  name: string
  /** Not built yet: shown as a dark shape. */
  secret: boolean
  easy: Vector3
  easySize: number
  real: Vector3
  realSize: number
  /** Starting turn, so a familiar side shows first. */
  turn: number
  /** Moons keep the same face to their planets, so they do not spin here. Only Hyperion does. Venus really spins backward. */
  spin: number
}

/** Planets go around the Sun, so any `angle` is right at some time. Zero is straight across the screen. */
export const fromSun = (au: number, angle = 0): Vector3 =>
  new Vector3(SUN_X + AU * au * Math.cos(angle), 0, -AU * au * Math.sin(angle))

/** The far planets are all near the middle of the picture, so that he can slide straight out to them. */
const JUPITER_REAL = fromSun(JUPITER_AU, 0.08)

const isMoonOfAPlanet = (id: BodyId): boolean => id in places && isMoon(id as PlaceId)

const SATURN_REAL = fromSun(SATURN_AU, -0.05)
const URANUS_REAL = fromSun(URANUS_AU, 0.02)
const NEPTUNE_REAL = fromSun(NEPTUNE_AU, -0.012)

const beside = (planet: Vector3, km: number): Vector3 => planet.clone().setX(planet.x + real(km))
const besideJupiter = (km: number): Vector3 => beside(JUPITER_REAL, km)
const besideUranus = (km: number): Vector3 => beside(URANUS_REAL, km)

export const BODIES: Body[] = [
  { id: 'sun', name: 'Sun', secret: false, easy: new Vector3(-9.6, 0.2, -1), easySize: 3.4, real: fromSun(0), realSize: real(696_000), turn: 0, spin: 0.02 },
  { id: 'earth', name: 'Earth', secret: false, easy: new Vector3(-2.7, -0.5, 0), easySize: 1.3, real: EARTH_REAL, realSize: real(6371), turn: 0.1, spin: 0.1 },
  { id: 'moon', name: places.moon.name, secret: false, easy: new Vector3(0.1, 1.5, 0.3), easySize: 0.55, real: EARTH_REAL.clone().setX(EARTH_REAL.x + MOON_DISTANCE), realSize: real(1737), turn: -Math.PI / 2, spin: 0 },
  { id: 'mars', name: places.mars.name, secret: false, easy: new Vector3(2.7, -0.7, 0.2), easySize: 0.9, real: fromSun(MARS_AU, 0.4), realSize: real(3390), turn: -0.4, spin: 0.1 },
  { id: 'belt', name: 'Asteroid Belt', secret: false, easy: new Vector3(5.7, -1.5, 0.2), easySize: 0.9, real: fromSun(2.6, 0.45), realSize: real(470), turn: 0, spin: 0.04 },
  { id: 'vesta', name: places.vesta.name, secret: false, easy: new Vector3(4.6, 1.1, 0.2), easySize: 0.48, real: fromSun(2.36, -0.35), realSize: real(263), turn: 1.6, spin: 0.1 },
  { id: 'ceres', name: places.ceres.name, secret: false, easy: new Vector3(5.7, -1.5, 0.2), easySize: 0.55, real: fromSun(2.77, 0.18), realSize: real(470), turn: 0.2, spin: 0.1 },
  { id: 'venus', name: places.venus.name, secret: false, easy: new Vector3(-4.9, -2.1, 0.2), easySize: 0.75, real: fromSun(VENUS_AU, -1), realSize: real(6052), turn: 0.6, spin: -0.1 },
  { id: 'mercury', name: places.mercury.name, secret: false, easy: new Vector3(-4.6, 2.2, 0.2), easySize: 0.6, real: fromSun(MERCURY_AU, 2.9), realSize: real(2440), turn: 0.6, spin: 0.05 },
  { id: 'jupiter', name: places.jupiter.name, secret: false, easy: new Vector3(9, 4, -3), easySize: 1.75, real: JUPITER_REAL, realSize: real(69_911), turn: -0.5, spin: 0.1 },
  { id: 'europa', name: places.europa.name, secret: false, easy: new Vector3(6.4, 4.8, -1.6), easySize: 0.42, real: besideJupiter(671_000), realSize: real(1561), turn: -0.3, spin: 0 },
  { id: 'io', name: places.io.name, secret: false, easy: new Vector3(6.5, 2.7, -1.6), easySize: 0.47, real: besideJupiter(421_800), realSize: real(1822), turn: 2.4, spin: 0 },
  { id: 'ganymede', name: places.ganymede.name, secret: false, easy: new Vector3(11.5, 5, -1.6), easySize: 0.66, real: besideJupiter(1_070_400), realSize: real(2631), turn: -1.1, spin: 0 },
  { id: 'callisto', name: places.callisto.name, secret: false, easy: new Vector3(11.6, 2.6, -1.6), easySize: 0.6, real: besideJupiter(1_882_700), realSize: real(2410), turn: -0.6, spin: 0 },
  { id: 'saturn', name: places.saturn.name, secret: false, easy: new Vector3(13.1, 1.4, -5), easySize: 1.05, real: SATURN_REAL, realSize: real(58_232), turn: 0, spin: 0.1 },
  { id: 'titan', name: places.titan.name, secret: false, easy: new Vector3(10, -0.2, -3.6), easySize: 0.62, real: beside(SATURN_REAL, 1_221_870), realSize: real(2575), turn: 0.6, spin: 0 },
  { id: 'enceladus', name: places.enceladus.name, secret: false, easy: new Vector3(16.2, 0.5, -3.6), easySize: 0.4, real: beside(SATURN_REAL, 238_020), realSize: real(252), turn: 0.4, spin: 0 },
  { id: 'mimas', name: places.mimas.name, secret: false, easy: new Vector3(9.9, 2.8, -3.6), easySize: 0.36, real: beside(SATURN_REAL, 185_540), realSize: real(198), turn: 0.5, spin: 0 },
  { id: 'iapetus', name: places.iapetus.name, secret: false, easy: new Vector3(16, 2.7, -3.6), easySize: 0.5, real: beside(SATURN_REAL, 3_561_000), realSize: real(735), turn: 1.6, spin: 0 },
  { id: 'hyperion', name: places.hyperion.name, secret: false, easy: new Vector3(13.2, -1.1, -3.6), easySize: 0.42, real: beside(SATURN_REAL, 1_500_000), realSize: real(135), turn: 0.4, spin: 0.3 },
  { id: 'uranus', name: places.uranus.name, secret: false, easy: new Vector3(9.7, -0.6, -3), easySize: 0.8, real: URANUS_REAL, realSize: real(25_362), turn: 1.9, spin: 0.06 },
  { id: 'miranda', name: places.miranda.name, secret: false, easy: new Vector3(7.88, -1.41, -2.02), easySize: 0.28, real: besideUranus(129_846), realSize: real(236), turn: -2.2, spin: 0 },
  { id: 'ariel', name: places.ariel.name, secret: false, easy: new Vector3(7.88, 0.06, -2.02), easySize: 0.32, real: besideUranus(190_929), realSize: real(579), turn: -1.2, spin: 0 },
  { id: 'umbriel', name: places.umbriel.name, secret: false, easy: new Vector3(11.17, 0.24, -2.02), easySize: 0.32, real: besideUranus(265_986), realSize: real(585), turn: 0, spin: 0 },
  { id: 'titania', name: places.titania.name, secret: false, easy: new Vector3(11.76, -0.67, -2.02), easySize: 0.42, real: besideUranus(436_298), realSize: real(788), turn: -0.9, spin: 0 },
  { id: 'oberon', name: places.oberon.name, secret: false, easy: new Vector3(11.17, -1.62, -2.02), easySize: 0.39, real: besideUranus(583_511), realSize: real(761), turn: -2.2, spin: 0 },
  { id: 'neptune', name: places.neptune.name, secret: false, easy: new Vector3(12.7, -3, -3), easySize: 0.82, real: NEPTUNE_REAL, realSize: real(24_622), turn: 1.1, spin: 0.08 },
  { id: 'triton', name: places.triton.name, secret: false, easy: new Vector3(14.6, -2.3, -2), easySize: 0.42, real: beside(NEPTUNE_REAL, 354_800), realSize: real(1353), turn: -1.6, spin: 0 },
  { id: 'pluto', name: places.pluto.name, secret: false, easy: new Vector3(7.6, -4.7, 0), easySize: 0.42, real: fromSun(PLUTO_AU, 0.01), realSize: real(1188), turn: 1.5, spin: 0.05 },
  // Made up, so it is not on the real map. One of the icy worlds in the Kuiper Belt, with something on it.
  { id: 'ruins', name: '???', secret: true, easy: new Vector3(12.5, -4.7, 0), easySize: 0.5, real: fromSun(45), realSize: real(20), turn: 0, spin: 0.15 },
]

/** A world on the real map, and how long a real robot took to get there (or people, for the Moon). */
export interface RealWorld {
  id: string
  name: string
  time?: string
  at: Vector3
  /** What he hears when he taps it. */
  hello?: Line
}

const TIMES: Partial<Record<BodyId, string>> = {
  moon: '3 days',
  venus: 'Almost 4 months',
  mars: '7 months',
  vesta: 'Almost 4 years',
  // https://science.nasa.gov/mission/juno/
  jupiter: '5 years',
  mercury: 'More than 6 years',
  // Cassini: https://science.nasa.gov/mission/cassini/
  saturn: 'Almost 7 years',
  // Voyager 2: https://science.nasa.gov/mission/voyager/
  uranus: 'More than 8 years',
  neptune: '12 years',
  // https://science.nasa.gov/mission/new-horizons/
  pluto: '9 and a half years',
}

/** Moons are left out, because they are too close to their planets. Ours shows up when he zooms in on Earth. */
export const REAL_WORLDS: RealWorld[] = BODIES.filter(({ id }) => id !== 'belt' && id !== 'ruins' && (id === 'moon' || !isMoonOfAPlanet(id))).map(
  ({ id, name, real }) => ({ id, name, time: TIMES[id], at: real }),
)

/** True if its model shows up without a wait. */
export const isQuick = (id: BodyId): boolean => id === 'belt' || id === 'ruins' || isPrepared(id)

/** The 3D model for a body, plus the part that spins. */
export function bodyModel(id: BodyId): { group: Group; ball: Object3D } {
  if (id === 'belt') return clump()
  if (id === 'ruins') return iceball()
  return id === 'pluto' ? withMoons(planet(id, true)) : planet(id, true)
}

/** All five moons of Pluto, much closer than they really are. Charon turns with Pluto, over the side without the heart. */
function withMoons({ group, ball }: { group: Group; ball: Object3D }): { group: Group; ball: Object3D } {
  ball.add(plutoMoonAt('charon', latLon(0, HEART.lon + 180).multiplyScalar(1.95), 0.36, true))
  group.add(
    plutoMoonAt('styx', new Vector3(-1.75, 1.15, -0.4), 0.1),
    plutoMoonAt('nix', new Vector3(-2.5, -0.75, 0.3), 0.14),
    plutoMoonAt('kerberos', new Vector3(-3.1, 0.7, -0.3), 0.1),
    plutoMoonAt('hydra', new Vector3(-0.6, 1.95, -0.5), 0.14),
  )
  return { group, ball }
}

/** A lump of ice, too far away to see what is on it. */
function iceball(): { group: Group; ball: Object3D } {
  const ball = solid(boulder(3), paint('#a9c4d8', 'frost'))
  return { group: new Group().add(ball), ball }
}

/** A few asteroids close together, to stand for the whole belt. `x, y, z, size` for each. */
const CLUMP = [
  [-0.35, 0.3, 0, 0.5],
  [0.5, 0.45, -0.2, 0.33],
  [0.3, -0.35, 0.2, 0.42],
  [-0.55, -0.5, -0.1, 0.24],
  [0.95, -0.1, 0, 0.18],
  [-0.95, 0.05, 0.1, 0.16],
  [0.05, 0.95, 0, 0.15],
]

function clump(): { group: Group; ball: Object3D } {
  const group = new Group()
  const ball = new Group()
  CLUMP.forEach(([x, y, z, size], i) => {
    const rock = solid(boulder(), paint('#9a8f86', 'rock'))
    rock.position.set(x, y, z)
    rock.rotation.set(i * 1.3, i * 2.1, 0)
    rock.scale.set(size, size * 0.8, size * 0.88)
    ball.add(rock)
  })
  group.add(ball)
  return { group, ball }
}
