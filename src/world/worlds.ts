import { MathUtils, Vector3 } from 'three'
import { LAND } from './continents'
import { bump, craterAt, fbm, latLon, scatterCraters, spot, stripes, toLat, toLon, within, type Storm } from './features'
import { callisto } from './jupiter/callisto'
import { europa } from './jupiter/europa'
import { ganymede } from './jupiter/ganymede'
import { io } from './jupiter/io'
import { jupiter } from './jupiter/jupiter'
import { enceladus } from './saturn/enceladus'
import { hyperion } from './saturn/hyperion'
import { iapetus } from './saturn/iapetus'
import { mimas } from './saturn/mimas'
import { saturn } from './saturn/saturn'
import { titan } from './saturn/titan'
import { ariel } from './uranus/ariel'
import { miranda } from './uranus/miranda'
import { oberon } from './uranus/oberon'
import { titania } from './uranus/titania'
import { umbriel } from './uranus/umbriel'
import { uranus } from './uranus/uranus'
import { neptune } from './neptune/neptune'
import { triton } from './neptune/triton'
import { charon } from './pluto/charon'
import { pluto } from './pluto/pluto'
import { ruins } from './kuiper/ruins'

export { latLon } from './features'
export type { Storm } from './features'

/**
 * A world is described only by rules: "in this direction, what is there?".
 * Real places follow NASA maps closely enough that the famous features are recognizable.
 */
export interface Surface {
  color: string
  /** 0 is sea level. Units are fractions of the radius, exaggerated so they read as chunky plastic. */
  height: number
  glow?: boolean
}

export interface World {
  surface(dir: Vector3): Surface
  tilt: number
  /** For a world that lies on its side: how far its upper end is turned toward us. It starts like that up close too. */
  lean?: number
  /** Up close, how far above its middle he looks from, in radians. Less than zero is from below, for worlds with their best side there. */
  above?: number
  /** Only for planets made of gas: storms that stir the clouds around them. */
  storms?: Storm[]
  /** How much of the stripes and swirls shows through the haze, from 0 to 1. */
  haze?: number
  /** Saturn's rings. */
  wideRings?: boolean
  /** Thin rings around the middle: how far out each one is, how wide, and its color. The world itself has a radius of 1. */
  rings?: { far: number; wide: number; color: string }[]
  /** Where ice shoots into space at the south pole, in degrees across and along the cracks there. */
  jets?: { across: number; along: number }[]
  /** Where gas and dark dust shoot out of the ice, and the wind blows them sideways. */
  plumes?: { lat: number; lon: number }[]
  /** Thick clouds hide the ground until radar looks through them. */
  veiled?: boolean
  /** Somebody built a giant gate here, long ago. Only for the made-up ruins. */
  gate?: boolean
}

export type WorldId =
  | 'sun'
  | 'earth'
  | 'moon'
  | 'mars'
  | 'vesta'
  | 'ceres'
  | 'venus'
  | 'mercury'
  | 'jupiter'
  | 'europa'
  | 'io'
  | 'ganymede'
  | 'callisto'
  | 'saturn'
  | 'titan'
  | 'enceladus'
  | 'mimas'
  | 'iapetus'
  | 'hyperion'
  | 'uranus'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'
  | 'neptune'
  | 'triton'
  | 'pluto'
  | 'charon'
  | 'ruins'

// ---------- Sun ----------

const sun: World = {
  tilt: 0,
  surface(d) {
    const n = fbm(d, 2.6, 2, 3.1)
    return { color: n > 0.12 ? '#fff0a8' : n > -0.1 ? '#ffd23e' : '#ffb21f', height: 0, glow: true }
  },
}

// ---------- Earth ----------

/** The outlines are drawn once onto a flat map, which makes each lookup instant. */
const MAP_W = 1440
const MAP_H = 720
let landMap: Uint8ClampedArray | null = null

function isLand(lat: number, lon: number): boolean {
  if (!landMap) {
    const canvas = document.createElement('canvas')
    canvas.width = MAP_W
    canvas.height = MAP_H
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    for (const shape of LAND) {
      ctx.beginPath()
      for (const [la, lo] of shape.outline) ctx.lineTo((lo + 180) * 4, (90 - la) * 4)
      ctx.closePath()
      ctx.globalCompositeOperation = shape.water ? 'destination-out' : 'source-over'
      ctx.fill()
    }
    landMap = ctx.getImageData(0, 0, MAP_W, MAP_H).data
  }
  const x = Math.floor(MathUtils.euclideanModulo(lon + 180, 360) * 4) % MAP_W
  const y = MathUtils.clamp(Math.floor((90 - lat) * 4), 0, MAP_H - 1)
  return landMap[(y * MAP_W + x) * 4 + 3] > 127
}

const DESERTS = [spot(23, 8, 19), spot(24, 25, 13), spot(23, 45, 12), spot(-25, 133, 13), spot(42, 100, 11), spot(-23, 18, 7), spot(35, -112, 6)]
const MOUNTAINS = [spot(33, 85, 9), spot(30, 92, 7), spot(46, -114, 6), spot(39, -107, 5), spot(56, -125, 6), spot(-12, -75, 4), spot(-22, -67, 4), spot(-33, -70, 3), spot(46, 10, 3), spot(8, 38, 5)]

const earth: World = {
  tilt: MathUtils.degToRad(-23.4),
  surface(d) {
    const wobble = fbm(d, 5, 2, 1.7) * 5
    const lat = toLat(d) + wobble * 0.5
    const lon = toLon(d) + (wobble * 0.5) / Math.max(0.3, Math.cos(MathUtils.degToRad(lat)))
    if (!isLand(lat, lon)) return lat > 82 ? { color: '#f4fbff', height: 0.02 } : { color: '#2f86e0', height: 0 }
    if (lat < -62 || (lat > 60 && lon > -58 && lon < -15)) return { color: '#f4fbff', height: 0.05 }
    if (MOUNTAINS.some((m) => within(d, m) < 1 + wobble * 0.08)) return { color: '#a98a63', height: 0.07 }
    if (DESERTS.some((s) => within(d, s) < 1 + wobble * 0.08)) return { color: '#f0cb74', height: 0.04 }
    if (lat > 66) return { color: '#dfeeea', height: 0.04 }
    return { color: Math.abs(lat) < 14 || lat > 48 ? '#2f9e4f' : '#5fc256', height: 0.04 }
  },
}

// ---------- Moon ----------

/** The dark "seas" you can see from Earth. */
const SEAS = [
  spot(33, -16, 18), spot(28, 18, 11), spot(8, 31, 14), spot(17, 59, 8), spot(-8, 51, 11), spot(-15, 35, 6),
  spot(-24, -39, 7), spot(-21, -17, 11), spot(18, -57, 14), spot(0, -45, 13), spot(38, -55, 9), spot(4, -22, 9), spot(56, 0, 5), spot(57, -18, 5), spot(56, 18, 5),
]
const TYCHO = spot(-43, -11, 5)
/** A giant bullseye: three rings around a small dark sea. */
const ORIENTALE = spot(-19, -93, 15)
const RINGS = [0.45, 0.7, 1]
/** Near the south pole, the Sun never reaches the bottom of these. */
const SHADOWS = [spot(-85, -35, 3.2), spot(-87, 60, 3.2), spot(-81, 110, 3)]

/** Also drawn on top of the seas. */
const MAIN_CRATERS = [TYCHO, spot(10, -20, 4), spot(8, -38, 2.5), ...SHADOWS]
const MOON_CRATERS = [
  ...MAIN_CRATERS,
  ...scatterCraters(110, 2, 7.5, 4.2).filter((c) => within(c.at, ORIENTALE) > 1.5 && [TYCHO, ...SHADOWS].every((s) => c.at.angleTo(s.at) > 0.25)),
]

const moon: World = {
  tilt: MathUtils.degToRad(-6),
  surface(d) {
    const wobble = fbm(d, 4, 2, 9.1)
    const sea = SEAS.some((s) => within(d, s) < 1 + wobble * 0.5)
    if (SHADOWS.some((s) => within(d, s) < 0.76)) return { color: '#0b0a0c', height: -0.04 }
    const crater = craterAt(d, sea ? MAIN_CRATERS : MOON_CRATERS)
    if (crater < 0.72) return { color: sea ? '#7b7f8f' : '#a5a8b4', height: -0.02 }
    if (crater < 1) return { color: '#f1f0ea', height: 0.035 }
    // Bright splash lines from the crash that made Tycho.
    const splash = within(d, TYCHO)
    if (splash < 7 && stripes(d, TYCHO, 9, 0.55 + splash * 0.05)) return { color: '#ffffff', height: sea ? 0 : 0.015 }
    const bullseye = within(d, ORIENTALE) + wobble * 0.08
    if (bullseye < 0.25) return { color: '#7b7f8f', height: -0.03 }
    if (RINGS.some((r) => Math.abs(bullseye - r) < 0.07)) return { color: '#f1f0ea', height: 0.05 }
    if (bullseye < 1) return { color: '#a5a8b4', height: -0.02 }
    return sea ? { color: '#8b8fa0', height: 0 } : { color: wobble > 0.08 ? '#d9d8d2' : '#c9c9c8', height: 0.015 }
  },
}

// ---------- Mars ----------

const VOLCANOES = [spot(19, -134, 9), spot(12, -104, 4), spot(1, -113, 3.5), spot(-8, -120, 4), spot(25, 147, 4)]
const HELLAS = spot(-42, 70, 15)
const DARK = [spot(8, 70, 9), spot(-2, 66, 7), spot(47, -22, 13), spot(-5, 0, 6), spot(-7, 15, 6), spot(-5, -12, 5), spot(-25, 130, 11), spot(-30, 160, 12), spot(-30, -150, 13), spot(-22, 100, 9)]
export const JEZERO = { lat: 18.4, lon: 77.6 }
const JEZERO_CRATER = spot(JEZERO.lat, JEZERO.lon, 5)
/** Mud and sand that the river dropped where it met the lake. */
const DELTA = spot(19, 74.5, 1.9)
const MARS_CRATERS = scatterCraters(60, 1.8, 5, 7.7).filter((c) => c.at.y < 0.35 && within(c.at, JEZERO_CRATER) > 4)

/** The dry river that once filled the lake in Jezero crater. */
const inRiver = (lat: number, lon: number): boolean => lon > 52 && lon < 73.5 && Math.abs(lat - 20 - Math.sin(lon * 0.42) * 1.7) < 0.8

const mars: World = {
  tilt: MathUtils.degToRad(-25),
  surface(d) {
    const lat = toLat(d)
    const lon = toLon(d)
    const wobble = fbm(d, 4, 2, 5.5)
    if (lat > 79 + wobble * 12 || lat < -77 + wobble * 12) return { color: '#fbf7f2', height: 0.04 }
    for (const v of VOLCANOES) {
      const r = within(d, v)
      if (r < 0.2) return { color: '#9c3f26', height: 0.1 }
      if (r < 1) return { color: r < 0.55 ? '#f0935a' : '#e27a45', height: (0.09 + 0.012 * v.size) * (1 - r) + 0.03 }
    }
    // The Mariner Valley (Valles Marineris), the giant canyon.
    if (lon > -96 && lon < -36) {
      const t = (lon + 96) / 60
      const middle = -7 - t * 6 + Math.sin(t * 9) * 1.6
      const width = 3.4 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + wobble * 3
      if (Math.abs(lat - middle) < width) return { color: '#7d2e1f', height: -0.06 }
    }
    if (inRiver(lat, lon)) return { color: '#5f2418', height: -0.03 }
    const jezero = within(d, JEZERO_CRATER)
    if (within(d, DELTA) < 1) return { color: '#f6dcae', height: 0 }
    if (jezero < 0.75) return { color: '#8a4a30', height: -0.03 }
    if (jezero < 1) return { color: '#f0a36a', height: 0.03 }
    if (within(d, HELLAS) < 1 + wobble * 0.4) return { color: '#efb27c', height: -0.04 }
    const crater = craterAt(d, MARS_CRATERS)
    if (crater < 0.7) return { color: '#b95a37', height: -0.015 }
    if (crater < 1) return { color: '#ee9a63', height: 0.025 }
    if (DARK.some((s) => within(d, s) < 1 + wobble * 0.9)) return { color: '#a04a30', height: 0.01 }
    return { color: wobble > 0.1 ? '#e8864f' : '#db7040', height: 0.015 }
  },
}

// ---------- Vesta ----------

const MARCIA = spot(10, -170, 8)
const CALPURNIA = spot(20, -161, 6)
const MINUCIA = spot(28, -155, 3.5)
/** Three craters in a row that look like a snowman. */
const SNOWMAN = [MARCIA, CALPURNIA, MINUCIA]
/** The giant crater at the south pole, with an older one half buried under it. */
const RHEASILVIA = spot(-75, -59, 57)
const VENENEIA = spot(-52, 170, 44)
const CORNELIA = spot(-9, -135, 6.5)
const VESTA_CRATERS = [
  ...SNOWMAN,
  CORNELIA,
  spot(-8, -51, 4.5),
  // The giant crater is young, so little has hit it since.
  ...scatterCraters(150, 1.8, 7, 2.6).filter((c) => within(c.at, RHEASILVIA) > 1.1 && c.at.angleTo(CALPURNIA.at) > 0.42 && c.at.angleTo(CORNELIA.at) > 0.24),
]
/** Bowls and shaved-off corners that make it a lumpy rock instead of a ball. */
const DENTS = [spot(30, 60, 42), spot(48, -80, 34), spot(5, 130, 30), spot(12, -20, 26)]
/** Long grooves around the middle, left by the crash at the south pole. `lon` is the middle of each one. */
const GROOVES = [
  { lat: 1, lon: -120, reach: 130, wide: 2.2 },
  { lat: -7, lon: -92, reach: 72, wide: 1.5 },
  { lat: 8, lon: -50, reach: 70, wide: 1.3 },
]

/** Vesta's overall shape: squashed from top to bottom, dented, and with a bite out of its south end. */
function vestaShape(d: Vector3, wobble: number): number {
  const crash = within(d, RHEASILVIA) + wobble * 0.08
  const dents = DENTS.reduce((sum, s) => sum + bump(1.7 * within(d, s)), 0)
  const bite = 0.45 * (1 - MathUtils.smoothstep(crash, 0.7, 1)) + 0.1 * bump((crash - 0.6) / 0.25)
  const rim = 0.2 * bump((crash - 1.05) / 0.12)
  const mountain = 0.36 * bump(crash / 0.27)
  return -0.5 * d.y * d.y - 0.2 * dents - 0.18 * bump(1.7 * within(d, VENENEIA)) - bite + rim + mountain
}

/** How deep in a groove this is, from 0 to 1. */
function grooveAt(d: Vector3, wobble: number): number {
  const lat = toLat(d) + wobble * 4
  const lon = toLon(d)
  const depths = GROOVES.map((g) => {
    const along = Math.abs(MathUtils.euclideanModulo(lon - g.lon + 180, 360) - 180)
    return MathUtils.smoothstep(g.reach - along, 0, 14) * bump((lat - g.lat) / g.wide)
  })
  return Math.max(...depths)
}

const vesta: World = {
  tilt: MathUtils.degToRad(-27),
  surface(d) {
    const wobble = fbm(d, 4, 2, 13.7)
    const shape = vestaShape(d, wobble)
    const dark = within(d, MARCIA) < 2.4 + wobble * 3
    // Mud slid down the sides of this one.
    const cornelia = within(d, CORNELIA)
    if (cornelia < 0.86) {
      const muddy = cornelia < 0.3 || stripes(d, CORNELIA, 8)
      return { color: muddy ? '#4a3d33' : '#e9e1d0', height: shape - 0.09 * (1 - cornelia) }
    }
    const crater = craterAt(d, VESTA_CRATERS)
    if (crater < 0.72) return { color: dark ? '#6d655d' : '#8d867c', height: shape - 0.045 }
    if (crater < 1) return { color: '#d9d2c4', height: shape + 0.03 }
    const groove = grooveAt(d, wobble)
    const height = shape + 0.015 - groove * 0.09
    const crash = within(d, RHEASILVIA) + wobble * 0.08
    if (crash < 0.94) return { color: Math.sin(crash * 26 + wobble * 9) > 0.2 ? '#b8b09d' : '#a59d8c', height }
    if (crash < 1.1) return { color: '#ddd6c6', height }
    if (groove > 0.45) return { color: '#8f877b', height }
    return { color: dark ? '#857b70' : wobble > 0.08 ? '#c6bfb1' : '#aaa397', height }
  },
}

// ---------- Ceres ----------

const OCCATOR = spot(20, -121, 8)
/** Salt, left behind where salty water dried up. */
const SALT = [spot(20, -122, 2.5), spot(21.5, -117.4, 1.2), spot(18.4, -117, 1), spot(16.5, -119, 0.8)]
const HAULANI = spot(6, 11, 2.6)
const AHUNA = spot(-10.5, -44, 4.5)
/** The biggest crater, softened until it is as flat as a pancake, with a small one in its bullseye. */
const KERWAN = spot(-11, 124, 18)
const INSITOR = spot(-11, 124, 3)
const OLD_BASINS = [spot(-46, -111, 10), spot(-42, -68, 14)]
/** Near the pole, the Sun never reaches the bottom of this one. */
const DARKEST = spot(76, -60, 7)
const CERES_CRATERS = [
  OCCATOR,
  HAULANI,
  INSITOR,
  DARKEST,
  ...scatterCraters(150, 1.8, 6.5, 8.3).filter((c) => [OCCATOR, KERWAN, DARKEST, AHUNA].every((s) => within(c.at, s) > 1.3 && c.at.angleTo(s.at) > 0.25)),
]

const ceres: World = {
  tilt: MathUtils.degToRad(-4),
  surface(d) {
    const wobble = fbm(d, 4, 2, 21.3)
    // Spinning fast makes it a little flat at the poles.
    const shape = -0.16 * d.y * d.y
    if (SALT.some((s) => within(d, s) < 1 + wobble)) return { color: '#ffffff', height: shape - 0.02 }
    const mountain = within(d, AHUNA)
    if (mountain < 1) return { color: stripes(d, AHUNA, 6) ? '#e9e7e4' : '#75706e', height: shape + 0.2 * (1 - mountain ** 2.5) }
    if (within(d, DARKEST) < 0.76) return { color: '#0b0a0c', height: shape - 0.06 }
    const crater = craterAt(d, CERES_CRATERS)
    if (crater < 0.72) return { color: '#4f4b4b', height: shape - 0.035 }
    if (crater < 1) return { color: '#87827f', height: shape + 0.03 }
    if (within(d, HAULANI) < 3.4 + wobble * 5) return { color: '#8d9099', height: shape + 0.01 }
    const pancake = within(d, KERWAN) + wobble * 0.06
    if (pancake < 0.93) return { color: '#807a77', height: shape - 0.03 }
    if (pancake < 1.04) return { color: '#989290', height: shape + 0.025 }
    if (OLD_BASINS.some((s) => within(d, s) < 1 + wobble * 0.3)) return { color: '#5b5655', height: shape - 0.04 }
    return { color: wobble > 0.08 ? '#716b69' : '#635e5d', height: shape + 0.01 }
  },
}

// ---------- Venus ----------

const MAAT_AT = { lat: 0.9, lon: -165.5 }
const MAAT = spot(MAAT_AT.lat, MAAT_AT.lon, 7)
/** Seven flat domes in a row, many times bigger than the real ones, on smooth lava that makes them stand out. */
const PANCAKES = [1, -2, 1.5, -1.5, 2, -1.5, 1].map((up, i) => spot(-30 + up, 11.8 + (i - 3) * 5.6, i % 2 ? 3.2 : 2.7))
const PANCAKE_PLAIN = [-12, -4, 4, 12].map((lon) => spot(-30, 11.8 + lon, 8))
/** Rings and cracks that look like a spider. */
const SPIDER_AT = { lat: 40, lon: 18 }
const SPIDER = spot(SPIDER_AT.lat, SPIDER_AT.lon, 4.2)
/** Where the legs leave the body, in degrees from straight sideways, and how much they bend. */
const LEGS = [[-52, -34], [-17, -16], [17, 16], [52, 34]]
const MAXWELL = spot(65, 6, 7.5)
const ARTEMIS = spot(-35, 135, 11)
const HIGHLANDS = [spot(68, -25, 17), spot(-5, 78, 13), spot(-7, 98, 14), spot(-9, 118, 11), spot(2, 172, 9), spot(27, -78, 10), spot(-8, -78, 6)]
const SMALL_VOLCANOES = scatterCraters(130, 1.3, 2.6, 3.9).filter((v) =>
  [...PANCAKES, SPIDER, MAXWELL, MAAT].every((s) => MathUtils.radToDeg(v.at.angleTo(s.at)) > s.size + 9),
)
const VENUS_CRATERS = [spot(12, 57, 3), spot(-30, 60, 2.4), spot(-56, -40, 2.8), spot(30, -130, 2.2), spot(52, 143, 2.6), spot(-27, -23, 2.6)]

/** Each of these says what one landmark looks like here, or nothing if it is somewhere else. */
type Landmark = (d: Vector3, wobble: number) => Surface | undefined

const pancakes: Landmark = (d, wobble) => {
  const r = Math.min(...PANCAKES.map((s) => within(d, s)))
  if (r < 0.88) return { color: '#ffc873', height: 0.05 }
  if (r < 1.05) return { color: '#7a350c', height: 0 }
  if (PANCAKE_PLAIN.some((s) => within(d, s) < 1 + wobble * 0.4)) return { color: '#a3591d', height: 0 }
}

const maat: Landmark = (d, wobble) => {
  const r = within(d, MAAT)
  if (r < 1) return volcano(r, 0.15)
  if (r < 4 && onLava(d, r, wobble)) return { color: '#ffe08a', height: 0.03 }
}

/** Winding rivers of lava, some longer than others. `reach` is the distance from the summit in volcano sizes. */
function onLava(d: Vector3, reach: number, wobble: number): boolean {
  const east = MathUtils.euclideanModulo(toLon(d) - MAAT_AT.lon + 180, 360) - 180
  const angle = Math.atan2(toLat(d) - MAAT_AT.lat, east) + wobble * 1.6 + Math.sin(reach * 3) * 0.12
  const longest = 2.6 + Math.sin(Math.round((angle * 9) / (Math.PI * 2)) * 2.4) * 0.8
  return reach < longest && Math.cos(angle * 9) > 0.1 + 0.8 * (reach / longest) ** 1.5
}

const spider: Landmark = (d, wobble) => {
  const r = within(d, SPIDER)
  const crack = r < 1 ? Math.sin(r * 19) > 0.1 : r < 3.3 && onLeg(d, r)
  if (crack) return { color: '#ffd27c', height: 0.04 }
  if (r < 3.9 + wobble) return { color: r < 1 ? '#7a350c' : '#8f4414', height: 0 }
}

/** Eight legs, four on each side, with a knee in each one. `reach` is the distance in body sizes. */
function onLeg(d: Vector3, reach: number): boolean {
  const east = Math.abs(toLon(d) - SPIDER_AT.lon) * Math.cos(MathUtils.degToRad(SPIDER_AT.lat))
  const angle = MathUtils.radToDeg(Math.atan2(toLat(d) - SPIDER_AT.lat, east))
  const bend = MathUtils.clamp((reach - 1.7) / 1.2, 0, 1)
  return LEGS.some(([from, turn]) => Math.abs(angle - from - bend * turn) * reach < 11)
}

const maxwell: Landmark = (d, wobble) => {
  const r = within(d, MAXWELL) + wobble * 0.5
  if (r < 0.8) return { color: '#fffaf0', height: 0.07 + 0.07 * (1 - r) }
  if (r < 1.35) return { color: '#a4541c', height: 0.05 }
}

const smallThings: Landmark = (d) => {
  const small = craterAt(d, SMALL_VOLCANOES)
  if (small < 1) return volcano(small, 0.05)
  const crater = craterAt(d, VENUS_CRATERS)
  if (crater < 0.7) return { color: '#8f4414', height: -0.02 }
  if (crater < 1.1) return { color: '#ffd89a', height: 0.03 }
}

function volcano(r: number, tall: number): Surface {
  if (r < 0.2) return { color: '#5e2408', height: tall * 0.7 }
  return { color: r < 0.55 ? '#f0a648' : '#cf7b2c', height: tall * (1 - r) + 0.02 }
}

const artemis: Landmark = (d, wobble) => {
  const ring = within(d, ARTEMIS) + wobble * 0.15
  if (Math.abs(ring - 1) < 0.09) return { color: '#6e2f0a', height: -0.03 }
  if (Math.abs(ring - 1.2) < 0.09) return { color: '#eda64e', height: 0.035 }
}

/** High ground, belts of cracks where the ground was pulled apart, and lava plains everywhere else. */
function plains(d: Vector3, wobble: number): Surface {
  if (HIGHLANDS.some((s) => within(d, s) < 1 + wobble * 1.4)) return { color: wobble > 0.02 ? '#f3bd62' : '#dc9a3e', height: 0.03 }
  const belt = Math.abs(fbm(d, 1.7, 3, 6.2))
  if (belt < 0.013 && wobble > -0.04) return { color: '#e8a548', height: 0.012 }
  if (belt < 0.035) return { color: '#8a4a14', height: 0 }
  return { color: wobble > 0.08 ? '#d98f35' : wobble < -0.1 ? '#a8641f' : '#c47a29', height: 0.01 }
}

const venus: World = {
  tilt: MathUtils.degToRad(-3),
  veiled: true,
  surface(d) {
    const wobble = fbm(d, 4, 2, 17.9)
    for (const landmark of [pancakes, maat, spider, maxwell, smallThings, artemis]) {
      const here = landmark(d, wobble)
      if (here) return here
    }
    return plains(d, wobble)
  },
}

// ---------- Mercury ----------

/** The biggest crater, almost a third as wide as the planet. Lava filled it with smooth, orange ground. */
const CALORIS = spot(31.5, 162.7, 18)
/** Cracks spread out from its middle, like the legs of a spider. */
const CALORIS_CRACKS = spot(30.5, 163, 9)
/** Three craters that look like a mouse: the head, named Disney, and two ears. */
const MOUSE = [spot(-61, 100, 8.4), spot(-70.5, 81, 5.2), spot(-70.5, 119, 5.2)]
/** Near both poles, the Sun never reaches the bottom of these. */
const COLD_CRATERS = [spot(83, 63, 4.6), spot(84.5, -75, 3.6), spot(82, -175, 3.4), spot(-85, -134, 5)]
/** Young craters, with bright lines that reach far across the planet. `reach` is in crater widths. */
const SPLASHES = [
  { crater: spot(58, 16, 3.4), reach: 17 },
  { crater: spot(-34, 12.5, 2.8), reach: 11 },
  { crater: spot(-11, -31, 2), reach: 6 },
]
/** Long cliffs, made when the planet shrank. The ground on one side was pushed up over the other. */
const CLIFFS = [cliff(-20, -68, -53, -86), cliff(-44, -50, -62, -14), cliff(18, 94, -16, 107)]

interface Cliff {
  from: Vector3
  /** Along the cliff, and across it toward the high side. */
  along: Vector3
  across: Vector3
  /** In degrees. */
  length: number
}

function cliff(lat: number, lon: number, endLat: number, endLon: number): Cliff {
  const [from, to] = [latLon(lat, lon), latLon(endLat, endLon)]
  const across = new Vector3().crossVectors(from, to).normalize()
  return { from, across, along: new Vector3().crossVectors(across, from), length: MathUtils.radToDeg(from.angleTo(to)) }
}

/** Degrees from the edge of the nearest cliff: above zero on its high side, below zero on its low side. */
function besideCliff(d: Vector3, wobble: number): number {
  for (const { from, along, across, length } of CLIFFS) {
    const t = MathUtils.radToDeg(Math.atan2(d.dot(along), d.dot(from))) / length
    if (t < 0 || t > 1) continue
    const off = MathUtils.radToDeg(Math.asin(d.dot(across))) + Math.sin(t * 13) * 1.1 + wobble * 2
    // It gets lower toward both ends.
    if (Math.abs(off) < 9 * Math.sqrt(Math.sin(Math.PI * t))) return off
  }
  return Infinity
}

/** On one of the bright lines around a young crater. Some are longer than others, and all get thinner toward the end. */
const inSplash = (d: Vector3): boolean =>
  SPLASHES.some(({ crater, reach }) => {
    const r = within(d, crater)
    const left = 1 - r / (stripes(d, crater, 4, 0) ? reach : reach * 0.55)
    return left > 0 && stripes(d, crater, 11, Math.cos(Math.min(1.5, (7 * left) / r)))
  })

/** Also drawn on top of the lava and the bright lines. */
const YOUNG_CRATERS = [...MOUSE, ...COLD_CRATERS, ...SPLASHES.map((s) => s.crater), spot(26, 168, 2), spot(42, 158, 1.6), spot(22, 156, 1.4)]
/** Far enough from everything he has to find. */
const isPlain = (at: Vector3): boolean =>
  YOUNG_CRATERS.every((s) => at.angleTo(s.at) > 0.24) && at.angleTo(MOUSE[0].at) > 0.5 && within(at, CALORIS) > 1.35 && besideCliff(at, 0) === Infinity
const MERCURY_CRATERS = [...YOUNG_CRATERS, ...scatterCraters(190, 1.6, 6, 5.3).filter((c) => isPlain(c.at))]

const mercury: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 4, 2, 17.9)
    // Black inside, with a little ice shining in the dark.
    if (COLD_CRATERS.some((s) => within(d, s) < 0.76)) return { color: fbm(d, 17, 1, 2.3) > 0.17 ? '#bfeaff' : '#0b0a0c', height: -0.05 }
    const splash = inSplash(d)
    const caloris = within(d, CALORIS) + wobble * 0.08
    const crater = craterAt(d, splash || caloris < 1 ? YOUNG_CRATERS : MERCURY_CRATERS)
    if (crater < 0.72) return { color: '#5c5350', height: -0.03 }
    if (crater < 1) return { color: '#ded3c6', height: 0.04 }
    if (splash) return { color: '#fbf8f0', height: 0.012 }
    if (within(d, CALORIS_CRACKS) < 1 && stripes(d, CALORIS_CRACKS, 9, 0.5)) return { color: '#9c6a42', height: -0.03 }
    if (caloris < 0.95) return { color: wobble > 0.05 ? '#dcab7a' : '#cf9a68', height: -0.02 }
    if (caloris < 1.08) return { color: '#c9b8a6', height: 0.045 }
    const step = besideCliff(d, wobble)
    if (Math.abs(step) < 0.9) return { color: '#2f2826', height: 0.02 }
    if (step > 0 && step < 9) return { color: step < 2.4 ? '#eadfd1' : '#beafa0', height: 0.1 * (1 - step / 9) + 0.01 }
    return { color: wobble > 0.1 ? '#b3a496' : wobble < -0.14 ? '#7d7c84' : '#9b8e84', height: 0.01 }
  },
}

/** How far mountains, craters and dents really push the ball in and out. The shading makes them look taller. */
export const RELIEF = 0.25

export const worlds: Record<WorldId, World> = {
  sun,
  earth,
  moon,
  mars,
  vesta,
  ceres,
  venus,
  mercury,
  jupiter,
  europa,
  io,
  ganymede,
  callisto,
  saturn,
  titan,
  enceladus,
  mimas,
  iapetus,
  hyperion,
  uranus,
  miranda,
  ariel,
  umbriel,
  titania,
  oberon,
  neptune,
  triton,
  pluto,
  charon,
  ruins,
}

/** The spot on a world of radius 1 at this latitude and longitude, on top of its bumps. */
export function onSurface(id: WorldId, lat: number, lon: number): Vector3 {
  const dir = latLon(lat, lon)
  return dir.multiplyScalar(1 + worlds[id].surface(dir).height * RELIEF)
}
