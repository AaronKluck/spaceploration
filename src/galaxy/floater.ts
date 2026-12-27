import { CatmullRomCurve3, DoubleSide, Group, Matrix4, Mesh, PlaneGeometry, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { flesh } from './flesh'

const UP = new Vector3(0, 1, 0)

interface Animal {
  group: Group
  move: (time: number) => void
}

/** One animal that flies around a planet of radius 1. Every third one is a spiral of bubbles, and the others are gliders. */
export function floater(i: number): { at: Group; float: (time: number) => void } {
  const { group: at, move } = i % 3 === 2 ? spiral() : glider()
  const size = 0.125 + ((i * 7) % 5) * 0.012
  at.scale.setScalar(size)
  const [side, up, ahead, turned] = [new Vector3(), new Vector3(), new Vector3(), new Matrix4()]
  return {
    at,
    float(time) {
      const [turn, high] = [i * 0.79 - time * 0.05, Math.sin(i * 2.3) * 0.62 + Math.sin(time * 0.3 + i) * 0.03]
      at.position.set(Math.cos(turn) * Math.cos(high), Math.sin(high), Math.sin(turn) * Math.cos(high))
      // Forward around the planet, with its back away from the ground.
      ahead.set(Math.sin(turn), 0, -Math.cos(turn))
      up.copy(at.position).addScaledVector(UP, 0.7).normalize()
      side.crossVectors(up, ahead).normalize()
      at.quaternion.setFromRotationMatrix(turned.makeBasis(side, up.crossVectors(ahead, side), ahead))
      at.position.multiplyScalar(1.1 + size)
      move(time + i * 1.3)
    },
  }
}

/** A ribbed bag of warm gas with wings like a manta ray's, a tail like a kite's, and a row of glowing eyes like a scallop's. */
function glider(): Animal {
  const bag = flesh('glider-bag', '1.0, 0.7, 0.4', { color: '#ffffff', roughness: 0.35 }, `
    vec3 c = mix(vec3(0.6, 0.09, 0.05), vec3(1.0, 0.55, 0.1), smoothstep(0.2, 0.95, abs(fract(vAt.x * 14.0) - 0.5) * 2.0));
    diffuseColor.rgb = c;
    totalEmissiveRadiance += c * 0.3;`)
  const wing = flesh('glider-wing', '0.3, 0.8, 0.9', { color: '#ffffff', side: DoubleSide }, `
    float vein = smoothstep(0.12, 0.03, abs(fract(vAt.y * 5.0 + vAt.x * 1.5) - 0.5));
    vec3 c = mix(vec3(0.03, 0.3, 0.45), vec3(0.1, 0.8, 0.8), vAt.x);
    diffuseColor.rgb = mix(c, vec3(1.0, 0.8, 0.4), vein * 0.7);
    totalEmissiveRadiance += c * 0.4;`)
  const lamp = flesh('glider-eyes', '0.5, 1.0, 0.9', { color: '#b6fff0', emissive: '#35ffd0', emissiveIntensity: 1.2 })
  const wings = [-1, 1].map((side) => new Mesh(once(`glider-wing-${side}`, () => wingShape(side)), wing))
  const group = new Group().add(new Mesh(once('glider-bag', bagShape), bag), new Mesh(once('glider-eyes', eyeShape), lamp), new Mesh(once('glider-tail', tailShape), flesh('glider-tail', '0.4, 0.8, 0.9', { color: '#17324a' })), ...wings)
  return { group, move: (time) => wings.forEach((one, i) => (one.rotation.z = (i * 2 - 1) * (0.12 + Math.sin(time * 1.8) * 0.3))) }
}

/** A spiral of living bubbles, like the raft of a violet snail, on a cord like a siphonophore's. */
function spiral(): Animal {
  const film = ['#ff4fae', '#35b6ff', '#ffb52e'].map((color, i) => {
    const skin = flesh(`bubble-${color}`, '1.0, 0.9, 1.0', { color, emissive: color, emissiveIntensity: 0.3, roughness: 0.08, transparent: true, opacity: 0.8 })
    return new Mesh(once(`bubbles-${i}`, () => bubbleShape(i)), skin)
  })
  const turning = new Group().add(...film)
  return {
    group: new Group().add(turning),
    move(time) {
      turning.rotation.y = time * 0.6
      // It pumps itself up and down.
      turning.scale.set(1 - Math.sin(time * 1.7) * 0.08, 1 + Math.sin(time * 1.7) * 0.14, 1 - Math.sin(time * 1.7) * 0.08)
    },
  }
}

/** Blunt in front, and long behind. */
function bagShape(): BufferGeometry {
  const shape = new SphereGeometry(1, 56, 16).rotateX(Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const rib = 1 - 0.09 * Math.abs(Math.cos(Math.atan2(y, x) * 7)) ** 6
    p.setXYZ(i, x * 0.6 * rib, y * 0.58 * rib + 0.25, z > 0 ? z : z * 1.8)
  }
  shape.computeVertexNormals()
  return shape
}

/** Wide at the body, with a tip that points back. */
function wingShape(side: number): BufferGeometry {
  const shape = new PlaneGeometry(1, 1, 12, 6)
  const [p, uv] = [shape.getAttribute('position'), shape.getAttribute('uv')]
  for (let i = 0; i < p.count; i++) {
    const [out, along] = [uv.getX(i), uv.getY(i) - 0.5]
    p.setXYZ(i, side * (0.3 + out * 2.1), out * out * 0.3 - 0.05, along * (2.2 * (1 - out) ** 0.8 + 0.06) - out * out * 0.9 - 0.1)
  }
  shape.computeVertexNormals()
  return shape
}

const eyeShape = (): BufferGeometry =>
  mergeGeometries(Array.from({ length: 7 }, (_, i) => new SphereGeometry(i % 2 ? 0.09 : 0.13, 8, 6).translate(Math.sin((i - 3) * 0.36) * 0.52, -0.16, 0.5 + Math.cos((i - 3) * 0.36) * 0.42)))

const tailShape = (): BufferGeometry => {
  const line = new CatmullRomCurve3([[0, 0.1, -1.5], [0.2, 0, -2.3], [-0.2, 0.1, -3], [0.1, 0, -3.7]].map((at) => new Vector3(...at)))
  return mergeGeometries([new TubeGeometry(line, 14, 0.06, 5), new SphereGeometry(0.17, 8, 6).translate(0.1, 0, -3.7)])
}

/** Every third bubble of the spiral, so that each color is one shape. */
const bubbleShape = (color: number): BufferGeometry =>
  mergeGeometries(
    Array.from({ length: 6 }, (_, n) => {
      const t = (n * 3 + color) / 17
      const [turn, wide] = [t * Math.PI * 4.4, 0.25 + 0.7 * Math.sin(t * Math.PI)]
      return new SphereGeometry(0.2 + 0.28 * Math.sin(t * Math.PI), 12, 9).translate(Math.cos(turn) * wide, (0.5 - t) * 2.8, Math.sin(turn) * wide)
    }),
  )
