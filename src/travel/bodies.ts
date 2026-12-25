import { DoubleSide, Group, MeshStandardMaterial, Object3D, RingGeometry, Vector3 } from 'three'
import { places, type PlaceId } from '../content/places'
import { paint, solid } from '../world/paint'
import { mysteryBall, planet } from '../world/planets'
import { boulder } from '../world/terrain'

export type BodyId = 'sun' | 'earth' | 'belt' | PlaceId | 'saturn'

/** One astronomical unit (Earth to the Sun) in the real view. Everything there is true to scale. */
export const AU = 8
export const SUN_X = -6.5
export const MARS_AU = 1.524
export const JUPITER_AU = 5.203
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
  /** Big moons always keep the same face to their planets, so they do not spin here. Venus really spins backward. */
  spin: number
}

/** Planets go around the Sun, so any `angle` is right at some time. Zero is straight across the screen. */
const fromSun = (au: number, angle = 0): Vector3 =>
  new Vector3(SUN_X + AU * au * Math.cos(angle), 0, -AU * au * Math.sin(angle))

/** Around its circle, so that it fits in the picture of the real map. */
const JUPITER_REAL = fromSun(JUPITER_AU, 0.6)

const besideJupiter = (km: number): Vector3 => JUPITER_REAL.clone().setX(JUPITER_REAL.x + real(km))

export const BODIES: Body[] = [
  { id: 'sun', name: 'Sun', secret: false, easy: new Vector3(-9.6, 0.2, -1), easySize: 3.4, real: fromSun(0), realSize: real(696_000), turn: 0, spin: 0.02 },
  { id: 'earth', name: 'Earth', secret: false, easy: new Vector3(-2.7, -0.5, 0), easySize: 1.3, real: EARTH_REAL, realSize: real(6371), turn: 0.1, spin: 0.1 },
  { id: 'moon', name: places.moon.name, secret: false, easy: new Vector3(0.1, 1.5, 0.3), easySize: 0.55, real: EARTH_REAL.clone().setX(EARTH_REAL.x + MOON_DISTANCE), realSize: real(1737), turn: -Math.PI / 2, spin: 0 },
  { id: 'mars', name: places.mars.name, secret: false, easy: new Vector3(2.7, -0.7, 0.2), easySize: 0.9, real: fromSun(MARS_AU), realSize: real(3390), turn: -0.4, spin: 0.1 },
  { id: 'belt', name: 'Asteroid Belt', secret: false, easy: new Vector3(5.7, -1.5, 0.2), easySize: 0.9, real: fromSun(2.6, 0.45), realSize: real(470), turn: 0, spin: 0.04 },
  { id: 'vesta', name: places.vesta.name, secret: false, easy: new Vector3(4.6, 1.1, 0.2), easySize: 0.48, real: fromSun(2.36, 0.62), realSize: real(263), turn: 1.6, spin: 0.1 },
  { id: 'ceres', name: places.ceres.name, secret: false, easy: new Vector3(5.7, -1.5, 0.2), easySize: 0.55, real: fromSun(2.77, 0.3), realSize: real(470), turn: 0.2, spin: 0.1 },
  { id: 'venus', name: places.venus.name, secret: false, easy: new Vector3(-4.9, -2.1, 0.2), easySize: 0.75, real: fromSun(VENUS_AU, 0.9), realSize: real(6052), turn: 0.6, spin: -0.1 },
  { id: 'mercury', name: places.mercury.name, secret: false, easy: new Vector3(-4.6, 2.2, 0.2), easySize: 0.6, real: fromSun(MERCURY_AU, 0.7), realSize: real(2440), turn: 0.6, spin: 0.05 },
  { id: 'jupiter', name: places.jupiter.name, secret: false, easy: new Vector3(7.7, 2.6, -3), easySize: 1.75, real: JUPITER_REAL, realSize: real(69_911), turn: -0.5, spin: 0.1 },
  { id: 'europa', name: places.europa.name, secret: false, easy: new Vector3(5.1, 3.4, -1.6), easySize: 0.42, real: besideJupiter(671_000), realSize: real(1561), turn: -0.3, spin: 0 },
  { id: 'io', name: places.io.name, secret: false, easy: new Vector3(5.2, 1.3, -1.6), easySize: 0.47, real: besideJupiter(421_800), realSize: real(1822), turn: 2.4, spin: 0 },
  { id: 'ganymede', name: places.ganymede.name, secret: false, easy: new Vector3(10.2, 3.6, -1.6), easySize: 0.66, real: besideJupiter(1_070_400), realSize: real(2631), turn: -1.1, spin: 0 },
  { id: 'callisto', name: places.callisto.name, secret: false, easy: new Vector3(10.3, 1.2, -1.6), easySize: 0.6, real: besideJupiter(1_882_700), realSize: real(2410), turn: -0.6, spin: 0 },
  { id: 'saturn', name: 'Saturn', secret: true, easy: new Vector3(10.2, -0.9, -5), easySize: 1.05, real: fromSun(9.54), realSize: real(58_232), turn: 0, spin: 0 },
]

/** The 3D model for a body, plus the part that spins. */
export function bodyModel(id: BodyId): { group: Group; ball: Object3D } {
  if (id === 'belt') return clump()
  return id === 'saturn' ? mystery() : planet(id)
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

/** A dark ball with a ring. */
function mystery(): { group: Group; ball: Object3D } {
  const group = new Group()
  const ball = mysteryBall()
  group.add(ball)
  const hoop = solid(new RingGeometry(1.35, 2.1, 96), new MeshStandardMaterial({ color: '#7a6cc9', emissive: '#2d2560', roughness: 0.9, side: DoubleSide }))
  hoop.rotation.set(1.15, 0.35, 0)
  group.add(hoop)
  return { group, ball }
}
