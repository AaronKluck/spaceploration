import {
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { planet } from '../world/planets'
import { clock, NOISE } from '../world/shading'
import { boulder } from '../world/terrain'
import type { PlaceId } from '../content/places'
import type { Thing } from './ringBoard'
import { SLOTS } from './ringBoard'
import { at, BALL, DISC, RADII, slotAngle } from './ringPlaces'

/** Everything in the ring puzzle that is not moving on its own. */

/** The planet in the middle, seen from above its north pole. Its own rings make room for the board. */
export function middleBall(id: PlaceId): { group: Object3D; ball: Mesh } {
  const { ball } = planet(id)
  const own = ball.getObjectByName('rings')
  if (own) own.visible = false
  const group = new Group().add(ball)
  group.scale.setScalar(BALL)
  return { group, ball }
}

/** Bright bands of tiny ice, with a dark lane for every row of chunks. */
export const ringDisc = (): Mesh => {
  const lanes = RADII.map((r) => `a *= 1.0 - 0.86 * smoothstep(0.31, 0.25, abs(r - ${r.toFixed(2)}));`).join('\n')
  const disc = new Mesh(
    new RingGeometry(DISC.from, DISC.to, 180, 1).rotateX(-Math.PI / 2),
    new ShaderMaterial({
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time: clock },
      vertexShader: 'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vAt; uniform float time;
        ${NOISE}
        void main() {
          float r = length(vAt.xz);
          float a = 0.72 * smoothstep(${DISC.from.toFixed(2)}, 1.72, r) * smoothstep(${DISC.to.toFixed(2)}, 4.17, r);
          ${lanes}
          float stripes = noise(vec3(r * 26.0, 4.0, 9.0)) * 0.6 + noise(vec3(r * 90.0, 2.0, 3.0)) * 0.4;
          vec3 c = mix(vec3(0.42, 0.33, 0.25), vec3(1.0, 0.88, 0.7), stripes);
          // Countless pieces of ice glint in the light.
          float glint = pow(noise(vec3(vAt.xz * 26.0, time * 0.7)), 9.0);
          gl_FragColor = vec4(c * 0.72 + glint * 1.6, a * (0.72 + 0.28 * stripes));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  disc.position.y = -0.3
  disc.renderOrder = -1
  return disc
}

/** A small dot on every spot of a lane, so that he can see what lines up. */
export function laneDots(lane: number): InstancedMesh {
  const dots = new InstancedMesh(once('lane-dot', () => new SphereGeometry(0.045, 10, 8)), once('lane-dot-paint', () => new MeshBasicMaterial({ color: '#8f86c9' })), SLOTS)
  const [m, p] = [new Matrix4(), new Vector3()]
  for (let i = 0; i < SLOTS; i++) dots.setMatrixAt(i, m.setPosition(at({ r: RADII[lane], a: slotAngle(i) }, -0.2, p)))
  return dots
}

const LOOSE = 7

/** Broken pieces that only just hold together, with light shining out between them. */
function loosePieces(): BufferGeometry {
  return mergeGeometries(
    Array.from({ length: LOOSE }, (_, i) => {
      const out = new Vector3().setFromSphericalCoords(0.235, Math.acos(1 - (2 * (i + 0.5)) / LOOSE), i * 2.4)
      return boulder(3).clone().scale(0.33, 0.3, 0.33).rotateX(i * 1.7).rotateY(i * 2.3).translate(out.x, out.y, out.z)
    }),
  )
}

const inner = (): MeshBasicMaterial => once('ice-light', () => new MeshBasicMaterial({ color: '#ff9d2e' }))

/** About 0.7 across. A solid chunk is one big smooth block. A cracked one is a bunch of loose pieces. */
export function thingModel(thing: Thing): Group {
  const g = new Group()
  if (thing === 'moon') {
    // Pan really looks like this, with a ridge all around its middle: https://science.nasa.gov/saturn/moons/pan/
    g.add(
      solid(once('pan', () => mergeGeometries([new SphereGeometry(0.27, 36, 24).scale(1, 0.85, 1), new TorusGeometry(0.29, 0.1, 14, 48).scale(1, 1, 0.45).rotateX(Math.PI / 2)])), paint('#c98f5e', 'rock')),
    )
  } else if (thing === 'solid') {
    g.add(solid(once('ice-block', () => boulder(6).clone().scale(0.78, 0.7, 0.74)), paint('#7cc4ee', 'frost')))
  } else {
    g.add(solid(once('ice-loose', loosePieces), paint('#f4fbff', 'frost')), new Mesh(once('ice-core', () => new SphereGeometry(0.22, 20, 14)), inner()))
  }
  return g
}

/** A ring around a chunk. */
export function marker(color: string, size = 0.46): Mesh {
  const ring = new Mesh(new TorusGeometry(size, 0.045, 10, 44).rotateX(Math.PI / 2), new MeshBasicMaterial({ color, depthTest: false, transparent: true }))
  ring.renderOrder = 6
  return ring
}

/** Broken bits fly in all directions. */
export const bit = (): Mesh => solid(once('ice-bit', () => boulder(2).clone().scale(0.26, 0.2, 0.2)), paint('#f4fbff', 'frost'))
export const snowball = (): Mesh => solid(once('snowball', () => new SphereGeometry(0.2, 24, 18)), paint('#ffffff', 'cloth'))
