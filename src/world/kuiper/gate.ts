import { CircleGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Quaternion, TorusGeometry, Vector3, type Material } from 'three'
import { once } from '../../core/once'
import { latLon } from '../features'
import { paint, solid } from '../paint'
import { GATE } from './ruins'

/** The only thing that somebody built on the made-up icy world, long ago. Nothing may show what they looked like. */

/** The same strange metal as the pieces of the star map. */
export const ALIEN_METAL = '#4b3f8f'
const GLOW = '#58f3ff'
/** On the globe it leans back this far, in radians, so that he sees a ring from above, and not only its edge. */
const LEAN = 0.95

/** Shines by itself, in its own color. */
export const shining = (color: string, strength = 1.6): Material =>
  once(`shining-${color}-${strength}`, () => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: strength, roughness: 0.4 }))

/** Stands where the gate is, with its foot in the ground. Taps go through it to the ground. */
function standing(...parts: Mesh[]): Group {
  const g = new Group().add(...parts)
  const out = latLon(GATE.lat, GATE.lon)
  const east = new Vector3(0, 1, 0).cross(out).normalize()
  const north = new Vector3().crossVectors(out, east)
  g.position.copy(out).multiplyScalar(0.99).addScaledVector(north, -0.08)
  g.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(east, north, out)).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2 - LEAN))
  g.traverse((part) => (part.raycast = () => undefined))
  return g
}

/** The giant round gate. */
export function gateOnGlobe(isFar: boolean): Group {
  const round = isFar ? 24 : 72
  const ring = new TorusGeometry(0.15, 0.025, isFar ? 6 : 14, round).translate(0, 0.12, 0)
  const light = new TorusGeometry(0.12, 0.007, 6, round).translate(0, 0.12, 0)
  return standing(solid(ring, paint(ALIEN_METAL, 'metal')), new Mesh(light, shining(GLOW)))
}

/** Once he has the warp drive, the gate stays awake: a sheet of light fills it. */
export function openGate(): Group {
  const sheet = new Mesh(new CircleGeometry(0.12, 48).translate(0, 0.12, 0), once('ruins-open-gate', () => new MeshBasicMaterial({ color: '#8d7bff', side: DoubleSide })))
  const middle = new Mesh(new CircleGeometry(0.054, 32).translate(0, 0.12, 0.002), once('ruins-open-gate-middle', () => new MeshBasicMaterial({ color: '#dffcff', side: DoubleSide })))
  return standing(sheet, middle)
}

/** The same gate, far behind the cliff where he lands. */
export function gateBehindCliff(): Group {
  const g = new Group().add(
    solid(new TorusGeometry(13, 2, 16, 80), paint(ALIEN_METAL, 'metal')),
    new Mesh(new TorusGeometry(10.8, 0.4, 8, 80), shining(GLOW)),
  )
  // A tall screen shows less to the side.
  g.position.set(innerHeight > innerWidth ? -24 : -40, 7, -78)
  g.rotation.y = 0.3
  return g
}
