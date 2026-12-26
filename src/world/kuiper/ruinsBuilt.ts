import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../../core/once'
import { quality } from '../../core/quality'
import { latLon } from '../features'
import { paint, solid } from '../paint'
import { GARDEN, GATE, LAMPS, SPIRAL, STAIRS } from './ruins'

/** What somebody built on the made-up icy world, long ago. Nothing here may show what they looked like. */

/** The same strange metal as the pieces of the star map. */
export const ALIEN_METAL = '#4b3f8f'
const GLOW = '#58f3ff'
/** How far into the ball things are sunk, because the ground is not quite even. */
const SINK = 0.012

/** Shines by itself, in its own color. */
export const shining = (color: string, strength = 1.6): Material =>
  once(`shining-${color}-${strength}`, () => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.4 }))

/** Stands a group on the ground here. Its own up is away from the ball, and `turn` spins it around that. */
function standing(lat: number, lon: number, turn: number, ...parts: Mesh[]): Group {
  const g = new Group().add(...parts)
  const up = latLon(lat, lon)
  g.position.copy(up).multiplyScalar(1 - SINK)
  g.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), turn))
  return g
}

/** A ring of leaning pillars around a giant round gate that is half buried. */
function gate(rough: boolean): Group {
  const round = rough ? 24 : 72
  const pillars = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + 0.35
    const tall = 0.15 + 0.05 * Math.abs(Math.sin(i * 7.3))
    // One fell over.
    const lean = i === 6 ? 1.35 : 0.06 * Math.sin(i * 3.1)
    return new CylinderGeometry(0.012, 0.02, tall, 6).translate(0, tall / 2, 0).rotateZ(lean).translate(Math.cos(a) * 0.235, 0, Math.sin(a) * 0.235)
  })
  const ring = new TorusGeometry(0.125, 0.021, rough ? 6 : 14, round).translate(0, 0.055, 0)
  const light = new TorusGeometry(0.1, 0.006, 6, round).translate(0, 0.055, 0)
  return standing(GATE.lat, GATE.lon, 0.5, solid(mergeGeometries([ring, ...pillars])!, paint(ALIEN_METAL, 'metal')), new Mesh(light, shining(GLOW)))
}

/** A garden that is frozen under a dome of clear ice. Its plants curl, and are not green. */
function garden(): Group {
  const size = MathUtils.degToRad(GARDEN.size)
  const spots = Array.from({ length: 13 }, (_, i) => {
    const r = size * 0.78 * Math.sqrt((i + 0.4) / 13)
    return { x: Math.cos(i * 2.4) * r, z: Math.sin(i * 2.4) * r, tall: 0.045 + 0.05 * (1 - r / size), kind: i % 3 }
  })
  const stems = spots.map(({ x, z, tall }) => new CylinderGeometry(0.004, 0.006, tall, 6).translate(x, tall / 2, z))
  const heads = (kind: number, shape: (tall: number) => BufferGeometry) =>
    mergeGeometries(spots.filter((s) => s.kind === kind).map(({ x, z, tall }) => shape(tall).translate(x, tall, z)))!
  const dome = new Mesh(
    new SphereGeometry(size * 1.02, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.78, 1),
    once('ruins-ice-dome', () => new MeshPhysicalMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.24, roughness: 0.08, clearcoat: 1, depthWrite: false })),
  )
  dome.renderOrder = 1
  const rim = new TorusGeometry(size * 1.02, 0.011, 8, 48).rotateX(Math.PI / 2)
  return standing(
    GARDEN.lat,
    GARDEN.lon,
    0,
    solid(mergeGeometries(stems)!, '#2f7f78'),
    solid(heads(0, () => new SphereGeometry(0.019, 12, 8)), '#ff7ab8'),
    solid(heads(1, () => new ConeGeometry(0.02, 0.05, 8).translate(0, 0.01, 0)), '#26c4a8'),
    solid(heads(2, () => new TorusGeometry(0.015, 0.006, 6, 14)), '#ffb23e'),
    solid(rim, paint(ALIEN_METAL, 'metal')),
    dome,
  )
}

/** One staircase for somebody huge, and one for somebody tiny, side by side. Every other step is dark, so they show from above too. */
function stairs(): Group {
  const flight = (steps: number, wide: number, x: number) => {
    const [tall, deep] = [0.17 / steps, 0.34 / steps]
    return Array.from({ length: steps }, (_, i) => new BoxGeometry(wide, tall * (i + 1), deep).translate(x, (tall * (i + 1)) / 2, 0.17 - deep * (i + 0.5)))
  }
  const [giant, tiny] = [flight(4, 0.19, -0.08), flight(16, 0.1, 0.09)]
  const every = (odd: number) => mergeGeometries([giant, tiny].flatMap((steps) => steps.filter((_, i) => i % 2 === odd)))!
  return standing(STAIRS.lat, STAIRS.lon, 0.35, solid(every(0), '#c9a6ff'), solid(every(1), '#3d2a7d'))
}

/** Lamps beside an old road. Only one is still on. */
function lamps(): Group {
  const g = new Group()
  for (let i = 0; i < 7; i++) {
    const isOn = i === 4
    const post = new CylinderGeometry(0.007, 0.01, 0.1, 6).translate(0, 0.05, 0)
    const bulb = new SphereGeometry(isOn ? 0.034 : 0.022, 16, 12).translate(0, 0.115, 0)
    g.add(standing(LAMPS.lat + 5, MathUtils.lerp(LAMPS.from, LAMPS.to, i / 6), 0, solid(post, paint(ALIEN_METAL, 'metal')), isOn ? new Mesh(bulb, shining('#ffc021', 2.6)) : solid(bulb, '#474c66')))
  }
  return g
}

function spiral(): Mesh {
  const middle = latLon(SPIRAL.lat, SPIRAL.lon)
  const east = new Vector3(0, 1, 0).cross(middle).normalize()
  const north = new Vector3().crossVectors(middle, east)
  const points = Array.from({ length: 90 }, (_, i) => {
    const t = i / 89
    const r = MathUtils.degToRad(SPIRAL.size) * 0.93 * t
    const a = t * SPIRAL.turns * Math.PI * 2
    return middle.clone().addScaledVector(east, Math.cos(a) * r).addScaledVector(north, Math.sin(a) * r).setLength(1.006)
  })
  return new Mesh(new TubeGeometry(new CatmullRomCurve3(points), quality.light ? 120 : 220, 0.0095, 6), shining(GLOW))
}

/** Once he has the warp drive, the gate stays awake: a sheet of light fills it. */
export function openGate(): Group {
  const sheet = new Mesh(new CircleGeometry(0.1, 48).translate(0, 0.055, 0), once('ruins-open-gate', () => new MeshBasicMaterial({ color: '#8d7bff', side: DoubleSide })))
  const middle = new Mesh(new CircleGeometry(0.045, 32).translate(0, 0.055, 0.002), once('ruins-open-gate-middle', () => new MeshBasicMaterial({ color: '#dffcff', side: DoubleSide })))
  const g = standing(GATE.lat, GATE.lon, 0.5, sheet, middle)
  g.traverse((part) => (part.raycast = () => undefined))
  return g
}

/** Far away, on the map, only what is big enough to see. Taps go through all of it to the ground. */
export function ruinsBuilt(isFar: boolean): Group {
  const g = new Group().add(gate(isFar), spiral())
  if (!isFar) g.add(garden(), stairs(), lamps())
  g.traverse((part) => (part.raycast = () => undefined))
  return g
}
