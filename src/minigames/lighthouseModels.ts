import { AdditiveBlending, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, RingGeometry, ShaderMaterial, Shape, ShapeGeometry, CylinderGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { once } from '../core/once'
import { grain, paint, solid } from '../world/paint'
import { edit } from '../world/shading'
import { roughen } from '../world/terrain'
import { BEAM_HEAD, beamLight, LIT_PLATE } from './lighthouseBeam'
import { EDGES, middleOf, SLICE, TOP } from './lighthousePlaces'

/** Room between two plates. */
const SEAM = 0.045
/** How much of its ring a wall fills, and how high it is. */
const THICK = 0.56
export const WALL = 0.62

/** Part of a ring, lying flat with its top at 0. It points along x, so that it can be turned to its slice. */
function arc(inner: number, outer: number, seam: number, tall: number, bevel: number): BufferGeometry {
  const shape = new Shape()
  const steps = 8
  const edge = (far: number): [number, number][] => {
    const half = SLICE / 2 - seam / far
    return Array.from({ length: steps + 1 }, (_, i) => {
      const turn = -half + (i / steps) * half * 2
      return [Math.cos(turn) * far, Math.sin(turn) * far]
    })
  }
  const all = [...edge(inner + seam), ...edge(outer - seam).reverse()]
  all.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
  return new ExtrudeGeometry(shape, { depth: tall - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, steps: 1 }).translate(0, 0, bevel - tall).rotateX(-Math.PI / 2)
}

export const plateShape = (ring: number): BufferGeometry => once(`deck-plate-${ring}`, () => arc(EDGES[ring], EDGES[ring + 1], SEAM + 0.02, 0.2, 0.02).translate(0, TOP, 0))

export const plateSkin = (): MeshPhysicalMaterial =>
  once('deck-plate-skin', () =>
    edit(new MeshPhysicalMaterial({ roughness: 0.55, metalness: 0.25, clearcoat: 0.2, bumpMap: grain(), bumpScale: 2 }), 'deck-plate', {
      uniforms: beamLight,
      vertex: ['varying vec2 vFloor;', 'vFloor = (instanceMatrix * vec4(transformed, 1.0)).xz;'],
      head: `varying vec2 vFloor; ${BEAM_HEAD}`,
      color: LIT_PLATE,
    }),
  )

/** Where the light stops in front of a wall. */
export const wallFront = (ring: number): number => middleOf(ring) - ((EDGES[ring + 1] - EDGES[ring]) * THICK) / 2

/** As wide as its whole slice, because that is how much light it stops. */
export const wallModel = (ring: number, number: number): Mesh => {
  const half = ((EDGES[ring + 1] - EDGES[ring]) * THICK) / 2
  const shape = once(`deck-wall-${ring}-${number % 3}`, () => roughen(arc(middleOf(ring) - half, middleOf(ring) + half, 0.0, WALL, 0.05).translate(0, WALL + TOP, 0), 0.09, 2.6, (number % 3) * 4 + ring))
  return solid(shape, once('deck-wall-skin', () => new MeshPhysicalMaterial({ color: '#bd8257', roughness: 0.7, bumpMap: grain(), bumpScale: 6 })))
}

/** A wall on wheels that he can push. Two side by side still look like two. */
export const cartModel = (ring: number): Mesh => {
  const half = ((EDGES[ring + 1] - EDGES[ring]) * THICK) / 2
  const shape = once(`deck-cart-${ring}`, () => arc(middleOf(ring) - half, middleOf(ring) + half, 0.12, WALL * 0.86, 0.07).translate(0, WALL + TOP, 0))
  const skin = once('deck-cart-skin', () => new MeshPhysicalMaterial({ color: '#7be0d0', emissive: '#0c6a66', emissiveIntensity: 0.5, roughness: 0.2, clearcoat: 1, metalness: 0.1 }))
  return solid(shape, skin)
}

/** On top of a wall that he can push now. It points along x. */
export const pushMark = (): Mesh =>
  flat('push', '#ffffff', () => {
    const arrow = new Shape()
    ;[[-0.3, -0.09], [0.02, -0.09], [0.02, -0.24], [0.34, 0], [0.02, 0.24], [0.02, 0.09], [-0.3, 0.09]].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)))
    return new ShapeGeometry(arrow).rotateX(-Math.PI / 2)
  })

/** The way out: a round hatch with a green glow. */
export function doorModel(): Group {
  const glow = new Mesh(once('deck-door-glow', () => new CylinderGeometry(0.3, 0.3, 0.05, 40)), new MeshBasicMaterial({ color: '#10d87a' }))
  const rim = solid(once('deck-door-rim', () => new TorusGeometry(0.36, 0.075, 14, 48).rotateX(-Math.PI / 2)), paint('#2f9e6a'))
  const shine = new Mesh(
    once('deck-door-shine', () => new CylinderGeometry(0.5, 0.3, 1.5, 32, 1, true).translate(0, 0.75, 0)),
    once('deck-door-shine-skin', () => new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      vertexShader: 'varying float high; void main() { high = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float high; void main() { gl_FragColor = vec4(vec3(0.1, 0.85, 0.5) * pow(max(0.0, 1.0 - high), 1.6) * 0.5, 1.0); }',
    })),
  )
  shine.renderOrder = 3
  return new Group().add(glow, rim, shine)
}

const flat = (name: string, color: string, make: () => BufferGeometry, opacity = 1): Mesh => {
  const mesh = new Mesh(once(`deck-${name}`, make), once(`deck-mark-${color}`, () => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })))
  mesh.renderOrder = 6
  return mesh
}

/** Around every spot where he can go now. */
export const ringMark = (): Mesh => flat('ring', '#ffffff', () => new RingGeometry(0.27, 0.35, 40).rotateX(-Math.PI / 2), 0.95)
export const goodMark = (): Mesh => flat('good', '#ffe14a', () => new RingGeometry(0.25, 0.4, 40).rotateX(-Math.PI / 2))

/** The beam would get him there. */
export function crossMark(): Group {
  const bars = (wide: number): BufferGeometry => mergeGeometries([1, -1].map((side) => new RoundedBoxGeometry(0.5 + wide, 0.02, 0.11 + wide, 2, 0.01).rotateY((side * Math.PI) / 4)))
  const [white, red] = [flat('cross-white', '#fffffe', () => bars(0.08)), flat('cross-red', '#e0142c', () => bars(0))]
  red.renderOrder = 7
  return new Group().add(white, red)
}
