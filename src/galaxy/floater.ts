import { CatmullRomCurve3, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'

const BELL = ['#7ff5e4', '#fff0a0', '#9fd0ff']
const UP = new Vector3(0, 1, 0)

/** One animal: a bell full of warm gas with a bright rim, and long arms that trail below it. */
export function floater(i: number): { at: Group; float: (time: number) => void } {
  const color = BELL[i % BELL.length]
  const skin = once(`floater-${color}`, () => new MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.3, side: DoubleSide }))
  const bright = once('floater-bright', () => new MeshBasicMaterial({ color: '#ff5fa8' }))
  const bell = new Mesh(once('floater-bell', bellShape), skin)
  const [rim, arms] = [new Mesh(once('floater-rim', () => new TorusGeometry(1, 0.09, 6, 24).rotateX(Math.PI / 2)), bright), new Mesh(once('floater-arms', armShape), bright)]
  const at = new Group().add(bell, rim, arms)
  const size = 0.1 + ((i * 7) % 5) * 0.014
  at.scale.setScalar(size)
  const lean = new Vector3()
  return {
    at,
    float(time) {
      const [turn, high] = [i * 0.79 + time * 0.035, Math.sin(i * 2.3) * 0.62 + Math.sin(time * 0.3 + i) * 0.03]
      at.position.set(Math.cos(turn) * Math.cos(high), Math.sin(high), Math.sin(turn) * Math.cos(high))
      // Away from the ground, but mostly up, so that we see it from the side.
      at.quaternion.setFromUnitVectors(UP, lean.copy(at.position).addScaledVector(UP, 1.6).normalize())
      at.position.multiplyScalar(1.1 + size)
      const push = Math.sin(time * 1.7 + i * 1.3)
      bell.scale.set(1 + push * 0.1, 1 - push * 0.14, 1 + push * 0.1)
      rim.scale.setScalar(1 + push * 0.1)
      arms.scale.set(1 - push * 0.1, 1 + push * 0.16, 1 - push * 0.1)
    },
  }
}

/** A tall bell with eight soft ribs. */
function bellShape(): BufferGeometry {
  const shape = new SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1)
  const at = shape.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const rib = 1 + Math.cos(Math.atan2(at.getZ(i), at.getX(i)) * 8) * 0.06
    at.setX(i, at.getX(i) * rib)
    at.setZ(i, at.getZ(i) * rib)
  }
  shape.computeVertexNormals()
  return shape
}

/** Six wavy arms, as one shape. */
const armShape = (): BufferGeometry =>
  mergeGeometries(
    Array.from({ length: 6 }, (_, i) => {
      const [x, z] = [Math.cos(i * 1.047) * 0.55, Math.sin(i * 1.047) * 0.55]
      const long = 1.7 + (i % 3) * 0.55
      const path = new CatmullRomCurve3([0, 0.3, 0.6, 1].map((down, n) => new Vector3(x + (n % 2 ? 0.16 : -0.1) * (n ? 1 : 0), -down * long, z + (n % 2 ? -0.1 : 0.14) * (n ? 1 : 0))))
      return new TubeGeometry(path, 8, 0.055, 4)
    }),
  )
