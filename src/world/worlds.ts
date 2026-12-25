import { MathUtils, Vector3 } from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { LAND } from './continents'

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
}

export type WorldId = 'sun' | 'earth' | 'moon' | 'mars'

const perlin = new ImprovedNoise()

function fbm(p: Vector3, scale: number, octaves: number, offset = 0): number {
  let sum = 0
  let amp = 0.5
  let f = scale
  for (let i = 0; i < octaves; i++) {
    sum += amp * perlin.noise(p.x * f + offset, p.y * f + offset, p.z * f + offset)
    amp *= 0.5
    f *= 2
  }
  return sum
}

/** Unit direction for a latitude and longitude in degrees. Matches SphereGeometry's texture layout. */
export function latLon(lat: number, lon: number, out = new Vector3()): Vector3 {
  const a = MathUtils.degToRad(lat)
  const b = MathUtils.degToRad(lon)
  return out.set(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b))
}

const toLat = (d: Vector3) => MathUtils.radToDeg(Math.asin(MathUtils.clamp(d.y, -1, 1)))
const toLon = (d: Vector3) => MathUtils.radToDeg(Math.atan2(-d.z, d.x))

/** A round feature, with its size in degrees. */
interface Spot {
  at: Vector3
  size: number
}
const spot = (lat: number, lon: number, size: number): Spot => ({ at: latLon(lat, lon), size })

/** 0 in the middle of the spot, 1 at its edge. */
const within = (d: Vector3, s: Spot): number =>
  MathUtils.radToDeg(Math.acos(MathUtils.clamp(d.dot(s.at), -1, 1))) / s.size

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
const TYCHO = spot(-43, -11, 4)

function scatterCraters(count: number, smallest: number, biggest: number, seed: number): Spot[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(1 - y * y)
    const a = golden * i + Math.sin(i * 91.7 + seed) * 0.4
    const chance = Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1
    return { at: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), size: smallest + chance ** 3 * (biggest - smallest) }
  })
}

const MOON_CRATERS = [TYCHO, spot(10, -20, 4), spot(8, -38, 2.5), spot(-58, -14, 6), spot(-88, 0, 5), ...scatterCraters(110, 2, 7.5, 4.2)]

function craterAt(d: Vector3, craters: Spot[]): number {
  let nearest = 9
  for (const c of craters) {
    // Cheap test first: most craters are nowhere near.
    if (d.dot(c.at) < 0.97) continue
    nearest = Math.min(nearest, within(d, c))
  }
  return nearest
}

const moon: World = {
  tilt: MathUtils.degToRad(-6),
  surface(d) {
    const wobble = fbm(d, 4, 2, 9.1)
    const sea = SEAS.some((s) => within(d, s) < 1 + wobble * 0.5)
    const crater = craterAt(d, sea ? MOON_CRATERS.slice(0, 5) : MOON_CRATERS)
    if (crater < 0.72) return { color: sea ? '#7b7f8f' : '#a5a8b4', height: -0.02 }
    if (crater < 1) return { color: '#f1f0ea', height: 0.035 }
    // Bright splash lines from the crash that made Tycho.
    const t = within(d, TYCHO)
    if (t < 7) {
      const east = latLon(0, 79)
      const up = new Vector3().crossVectors(TYCHO.at, east)
      const angle = Math.atan2(d.dot(up), d.dot(east))
      if (Math.cos(angle * 9) > 0.86 + t * 0.012) return { color: '#f1f0ea', height: sea ? 0 : 0.015 }
    }
    return sea ? { color: '#8b8fa0', height: 0 } : { color: wobble > 0.08 ? '#d9d8d2' : '#c9c9c8', height: 0.015 }
  },
}

// ---------- Mars ----------

const VOLCANOES = [spot(19, -134, 8), spot(12, -104, 4), spot(1, -113, 3.5), spot(-8, -120, 4), spot(25, 147, 4)]
const HELLAS = spot(-42, 70, 15)
const DARK = [spot(8, 70, 9), spot(-2, 66, 7), spot(47, -22, 13), spot(-5, 0, 6), spot(-7, 15, 6), spot(-5, -12, 5), spot(-25, 130, 11), spot(-30, 160, 12), spot(-30, -150, 13), spot(-22, 100, 9)]
const MARS_CRATERS = scatterCraters(60, 1.8, 5, 7.7).filter((c) => c.at.y < 0.35)
export const JEZERO = { lat: 18.4, lon: 77.6 }
const JEZERO_CRATER = spot(JEZERO.lat, JEZERO.lon, 3.2)

const mars: World = {
  tilt: MathUtils.degToRad(-25),
  surface(d) {
    const lat = toLat(d)
    const lon = toLon(d)
    const wobble = fbm(d, 4, 2, 5.5)
    if (lat > 79 + wobble * 12 || lat < -81 + wobble * 12) return { color: '#fbf7f2', height: 0.04 }
    for (const v of VOLCANOES) {
      const r = within(d, v)
      if (r < 0.2) return { color: '#9c3f26', height: 0.1 }
      if (r < 1) return { color: r < 0.55 ? '#f0935a' : '#e27a45', height: 0.13 * (1 - r) + 0.03 }
    }
    // The giant canyon, Valles Marineris.
    if (lon > -96 && lon < -36) {
      const t = (lon + 96) / 60
      const middle = -7 - t * 6 + Math.sin(t * 9) * 1.6
      const width = 3.4 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12)) + wobble * 3
      if (Math.abs(lat - middle) < width) return { color: '#7d2e1f', height: -0.06 }
    }
    const jezero = within(d, JEZERO_CRATER)
    if (jezero < 0.7) return { color: '#b98a5e', height: -0.02 }
    if (jezero < 1) return { color: '#f0a36a', height: 0.03 }
    if (within(d, HELLAS) < 1 + wobble * 0.4) return { color: '#efb27c', height: -0.04 }
    const crater = craterAt(d, MARS_CRATERS)
    if (crater < 0.7) return { color: '#b95a37', height: -0.015 }
    if (crater < 1) return { color: '#ee9a63', height: 0.025 }
    if (DARK.some((s) => within(d, s) < 1 + wobble * 0.9)) return { color: '#a04a30', height: 0.01 }
    return { color: wobble > 0.1 ? '#e8864f' : '#db7040', height: 0.015 }
  },
}

export const worlds: Record<WorldId, World> = { sun, earth, moon, mars }
