import { AdditiveBlending, CanvasTexture, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, type BufferGeometry, type Material, type Texture } from 'three'
import { once } from '../core/once'
import { edit } from '../world/shading'

const { PI } = Math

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
