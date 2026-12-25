import {
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { grainByPlace, grit, paint } from './paint'

const perlin = new ImprovedNoise()

export interface Crater {
  x: number
  z: number
  r: number
}

export interface Terrain {
  /** Soil in the light, and the darker rock in craters and hills. */
  soil: string
  rock: string
  craters: Crater[]
  /** Height far from the middle, before the bumps are added. */
  hills: (x: number, z: number) => number
  /** Inside this distance from the middle, the ground is flat. */
  flat: number
  width: number
  /** How many squares the ground has on each side. Fewer is faster. */
  detail?: number
}

/** Small bumps on top of big ones. */
export function bumps(x: number, y: number, z: number): number {
  return perlin.noise(x, y, z) + perlin.noise(x * 2.7, y * 2.7, z * 2.7) * 0.4 + perlin.noise(x * 7, y * 7, z * 7) * 0.16
}

/** A bowl with a raised rim. `d` is the distance from the center, in crater widths. */
function crater(d: number): number {
  if (d > 1.9) return 0
  const bowl = d < 1 ? -0.42 * (1 - d * d) : 0
  return bowl + 0.2 * Math.exp(-(((d - 1.04) / 0.22) ** 2))
}

export function heightAt(t: Terrain, x: number, z: number): number {
  const r = Math.hypot(x, z)
  const rough = MathUtils.smoothstep(r, t.flat, t.flat * 2.6)
  let h = (bumps(x * 0.11, 0.5, z * 0.11) * 0.55 + bumps(x * 0.5, 4.5, z * 0.5) * 0.09 + t.hills(x, z)) * rough
  for (const c of t.craters) h += crater(Math.hypot(x - c.x, z - c.z) / c.r) * c.r * 0.62
  return h
}

/** Ground that reaches the horizon, with the finest detail in the middle. */
export function terrain(t: Terrain): Mesh {
  const { detail = 240 } = t
  const shape = new PlaneGeometry(2, 2, detail, detail).rotateX(-Math.PI / 2)
  const p = shape.getAttribute('position')
  const uv = shape.getAttribute('uv')
  const colors = new Float32Array(p.count * 3)
  const spread = (v: number) => Math.sign(v) * (Math.abs(v) * 0.16 + Math.abs(v) ** 2.6 * 0.84) * (t.width / 2)
  const [soil, rock, c] = [new Color(t.soil), new Color(t.rock), new Color()]
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [spread(p.getX(i)), spread(p.getZ(i))]
    p.setXYZ(i, x, heightAt(t, x, z), z)
    // The texture repeats. Bending it a little hides that.
    uv.setXY(i, x / 4 + perlin.noise(x * 0.07, 2, z * 0.07) * 0.5, z / 4 + perlin.noise(x * 0.07, 7, z * 0.07) * 0.5)
    const deepest = Math.min(1, ...t.craters.map((k) => Math.hypot(x - k.x, z - k.z) / k.r))
    const dark = 0.35 + bumps(x * 0.06, 9, z * 0.06) * 0.7 + (1 - deepest) * 0.5
    c.copy(soil).lerp(rock, MathUtils.clamp(dark, 0, 1)).toArray(colors, i * 3)
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const material = once('terrain', () => new MeshStandardMaterial({ vertexColors: true, map: grit(), bumpMap: grit(), bumpScale: 3, roughness: 0.96 }))
  const mesh = new Mesh(shape, material)
  mesh.receiveShadow = true
  return mesh
}

/** A lumpy stone about 1 across. Less detail is faster, for stones that are small or far away. */
export const boulder = (detail = 7): BufferGeometry =>
  once(`boulder-${detail}`, () => grainByPlace(roughen(new IcosahedronGeometry(0.5, detail), 0.2, 2.6), 1.2))

/** Pushes every point in or out, as if the shape were broken stone. */
export function roughen(shape: BufferGeometry, amount: number, scale: number, shift = 0): BufferGeometry {
  // Corners start out with one point for each side they touch. Joined up, the shading is smooth across them.
  const stone = mergeVertices(shape.deleteAttribute('normal').deleteAttribute('uv'))
  stone.computeVertexNormals()
  const p = stone.getAttribute('position')
  const n = stone.getAttribute('normal')
  const v = new Vector3()
  const out = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    v.addScaledVector(out.fromBufferAttribute(n, i), bumps(v.x * scale + shift, v.y * scale, v.z * scale) * amount)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  stone.computeVertexNormals()
  return stone.setAttribute('uv', new Float32BufferAttribute(new Float32Array(p.count * 2), 2))
}

/** Loose stones, mostly small. `place` picks a spot for each one. */
export function stones(count: number, color: string, place: (at: Vector3) => void, shape = boulder()): InstancedMesh {
  const mesh = new InstancedMesh(shape, paint(color, 'rock'), count)
  const o = new Object3D()
  for (let i = 0; i < count; i++) {
    place(o.position)
    const size = 0.1 + Math.random() ** 5 * 1.3
    o.scale.set(size, size * (0.6 + Math.random() * 0.3), size * (0.7 + Math.random() * 0.5))
    o.rotation.y = Math.random() * 7
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
