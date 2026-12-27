import { AdditiveBlending, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, RingGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { flesh } from '../galaxy/flesh'
import { once } from '../core/once'
import { grain, solid } from '../world/paint'
import { clock, edit } from '../world/shading'
import { roughen } from '../world/terrain'
import type { Kind } from './lavaBoard'

/** Four shapes are enough that nobody sees them repeat. */
const SHAPES = 4
/** How high the top of a stone is. */
export const TOP = 0.2

const slab = (number: number, wide: number, tall: number): BufferGeometry =>
  once(`lava-slab-${number}-${wide}`, () => {
    const shape = roughen(new CylinderGeometry(wide, wide * 0.8, tall, 26, 4), 0.13, 2.4, number * 5 + 1)
    // The tops are flat, so that he can see where to stand.
    const p = shape.getAttribute('position')
    for (let i = 0; i < p.count; i++) if (p.getY(i) > tall * 0.42) p.setY(i, tall * 0.5 + (p.getY(i) - tall * 0.5) * 0.3)
    shape.computeVertexNormals()
    const uv = shape.getAttribute('uv')
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5, p.getZ(i) * 0.5)
    return shape
  })

/** How high the lava stands. The stones glow where it touches them. */
export const lavaLevel = { value: 0 }

/** Cool on top, and glowing hot at the bottom. */
const rock = (color: string): MeshPhysicalMaterial =>
  once(`lava-rock-${color}`, () =>
    edit(new MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3, bumpMap: grain(), bumpScale: 4, map: grain() }), 'lava-rock', {
      uniforms: { level: lavaLevel },
      vertex: ['varying float vHigh; uniform float level;', 'vHigh = (modelMatrix * vec4(transformed, 1.0)).y - level;'],
      head: 'varying float vHigh;',
      color: `
        diffuseColor.rgb = diffuse * (0.72 + 0.5 * texture2D(map, vMapUv).r);
        totalEmissiveRadiance += mix(vec3(1.0, 0.25, 0.03), vec3(1.0, 0.7, 0.2), smoothstep(0.08, -0.08, vHigh)) * smoothstep(0.15, 0.0, vHigh) * 1.5;`,
    }),
  )

export interface StoneModel {
  group: Group
  /** The upper half of a stone that holds twice. */
  lid?: Mesh
}

export function stoneModel(kind: Kind, number: number): StoneModel {
  const group = new Group()
  const shape = number % SHAPES
  if (kind === 'home') {
    group.add(turned(solid(slab(shape, 0.63, 0.5), rock('#7ec9bd')), number), nest())
    return { group }
  }
  if (kind === 'jet') {
    group.add(vent())
    return { group }
  }
  group.add(turned(solid(slab(shape, 0.55, 0.4), rock('#a79fe0')), number))
  if (kind !== 'thick') return { group }
  const lid = turned(solid(slab((shape + 1) % SHAPES, 0.45, 0.2), rock('#f3efff')), number + 2)
  lid.position.y = TOP + 0.09
  group.add(lid)
  return { group, lid }
}

function turned(mesh: Mesh, number: number): Mesh {
  mesh.rotation.y = number * 1.9
  return mesh
}

/** Points of glass around the back of the big stone. */
const nest = (): Mesh =>
  solid(
    once('lava-nest', () =>
      mergeGeometries(
        Array.from({ length: 9 }, (_, i) => {
          const turn = Math.PI * (0.86 + (i / 8) * 1.28)
          const tall = 0.34 + ((i * 5) % 4) * 0.1
          return new ConeGeometry(0.075, tall, 6).rotateZ(-Math.cos(turn) * 0.25).rotateX(Math.sin(turn) * 0.25).translate(Math.cos(turn) * 0.5, 0.25 + tall / 2, Math.sin(turn) * 0.5)
        }),
      ),
    ),
    flesh('lava-nest', '0.4, 1.0, 0.8', { color: '#3fe0b8', emissive: '#12b58c', emissiveIntensity: 0.7, roughness: 0.1, clearcoat: 1 }),
  )

/** A low cone with a hole. Lava runs down its sides in streaks. */
const vent = (): Mesh =>
  solid(
    once('lava-vent', () => roughen(new CylinderGeometry(0.25, 0.6, 0.62, 40, 8, true), 0.12, 3)),
    once('lava-vent-skin', () =>
      edit(new MeshPhysicalMaterial({ color: '#4a2146', roughness: 0.5, clearcoat: 0.5, side: DoubleSide, bumpMap: grain(), bumpScale: 5 }), 'lava-vent', {
        vertex: ['varying vec3 vPart;', 'vPart = position;'],
        head: 'varying vec3 vPart; uniform float clock;',
        uniforms: { clock },
        color: `
          float turn = atan(vPart.z, vPart.x), high = vPart.y + 0.31;
          float streak = smoothstep(0.9, 1.0, sin(turn * 2.5 + sin(high * 9.0) * 0.5) * 0.5 + 0.5);
          float run = 0.75 + 0.25 * sin(high * 22.0 + clock * 5.0 + turn * 2.0);
          float heat = gl_FrontFacing ? max(streak * run * smoothstep(-0.1, 0.25, high), smoothstep(0.52, 0.63, high)) : 1.0;
          heat = max(heat, smoothstep(0.42, 0.3, high) * 0.25);
          totalEmissiveRadiance += mix(vec3(1.0, 0.16, 0.01), vec3(1.0, 0.62, 0.12), heat) * heat * 1.5;`,
      }),
    ),
  )

const flat = (name: string, color: string, make: () => BufferGeometry, opacity = 1): Mesh => {
  const mesh = new Mesh(once(`lava-${name}`, make), once(`lava-mark-${color}-${opacity}`, () => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })))
  mesh.renderOrder = 3
  return mesh
}

/** Around every stone that he can tap now. */
export const ringMark = (): Mesh => flat('ring', '#ffffff', () => new RingGeometry(0.5, 0.58, 40).rotateX(-Math.PI / 2), 0.95)
export const goodMark = (): Mesh => flat('good', '#ffe14a', () => new RingGeometry(0.47, 0.62, 40).rotateX(-Math.PI / 2))

/** Somebody gets left behind if he hops there. */
export function crossMark(): Group {
  const bars = (wide: number): BufferGeometry => mergeGeometries([1, -1].map((side) => new RoundedBoxGeometry(0.62 + wide, 0.02, 0.13 + wide, 2, 0.01).rotateY((side * Math.PI) / 4)))
  const [white, red] = [flat('cross-white', '#ffffff', () => bars(0.08)), flat('cross-red', '#e0142c', () => bars(0))]
  red.renderOrder = 4
  return new Group().add(white, red)
}

/** Light from the ship that picks everybody up. */
export const beam = (): Mesh =>
  new Mesh(
    once('lava-beam', () => new CylinderGeometry(0.1, 0.62, 1, 32, 1, true).translate(0, 0.5, 0)),
    new MeshBasicMaterial({ color: '#ff8fd0', transparent: true, opacity: 0.28, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }),
  )
