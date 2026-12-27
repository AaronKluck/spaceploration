import {
  AdditiveBlending,
  CanvasTexture,
  CatmullRomCurve3,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { edit } from '../world/shading'

const { sin, cos, PI } = Math
const TURN = PI * 2

/** Bright in the middle and deeper at the edge, so that it looks round while it glows. */
export const lamp = (): Material =>
  once('glimmer-lamp', () =>
    edit(new MeshStandardMaterial({ roughness: 0.35 }), 'glimmer-lamp', {
      normal: 'totalEmissiveRadiance += diffuseColor.rgb * (0.35 + 1.5 * pow(clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0));',
    }),
  )

export const shine = (): Material => once('glimmer-shine', () => new MeshBasicMaterial({ map: softSpot(), blending: AdditiveBlending, transparent: true, depthWrite: false }))

export const bead = () => once('glimmer-bead', () => new SphereGeometry(1, 12, 9))
export const auraShape = (): BufferGeometry => once('glimmer-aura', () => new PlaneGeometry(1, 1))

/** A curved scale that stands up, and meets the others at its tip. */
export function petalShape(): BufferGeometry {
  return once('glimmer-petal', () => {
    const shape = new SphereGeometry(0.34, 10, 12, PI / 2 - 0.6, 1.2, 0, PI * 0.72).rotateX(PI / 2).rotateZ(PI)
    // The outside looks away from the middle, and the hinge is at 0.
    return shape.translate(0, -0.24, 0.21)
  })
}

export function hornShape(): BufferGeometry {
  return once('glimmer-horn', () => {
    const points = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15
      const [turn, far] = [t * TURN * 1.35 + 1.2, 0.27 - t * 0.2]
      return new Vector3(cos(turn) * far, sin(turn) * far, 0.07 + t * 0.09)
    })
    return mergeGeometries([new TubeGeometry(new CatmullRomCurve3(points), 40, 0.075, 9), new TorusGeometry(0.09, 0.035, 8, 18).translate(0, 0.02, 0.17)])
  })
}

/** A cone of thin rings, like a small feather tree. */
export function featherShape(): BufferGeometry {
  return once('glimmer-feather', () => {
    const points = Array.from({ length: 110 }, (_, i) => {
      const t = i / 109
      return new Vector3(cos(t * TURN * 9) * 0.21 * (1 - t) ** 0.8, sin(t * TURN * 9) * 0.21 * (1 - t) ** 0.8, t * 0.5)
    })
    return new TubeGeometry(new CatmullRomCurve3(points), 240, 0.013, 5)
  })
}

/** Round at the end, and thin where it joins. */
export function wingShape(): BufferGeometry {
  return once('glimmer-wing', () => {
    const shape = new SphereGeometry(0.25, 18, 14).translate(0, 0.25, 0)
    const p = shape.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      p.setXYZ(i, p.getX(i) * (0.35 + y * 1.15), y, p.getZ(i) * 0.1 + (y - 0.25) ** 2 * 0.5)
    }
    shape.computeVertexNormals()
    return shape
  })
}

/** White in the middle, and gone at the edge. */
function softSpot(): Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(0.45, '#777')
  fade.addColorStop(1, '#000')
  c.fillStyle = fade
  c.fillRect(0, 0, 128, 128)
  return new CanvasTexture(canvas)
}
