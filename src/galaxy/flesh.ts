import { MeshPhysicalMaterial, type MeshPhysicalMaterialParameters } from 'three'
import { once } from '../core/once'
import { edit, NOISE } from '../world/shading'

/**
 * Skin for made-up animals, with a soft bright rim, as if some light came through.
 * `code` can change `diffuseColor` and `totalEmissiveRadiance`, by `vAt` (the uv) and `vPart` (the place on the shape).
 */
export const flesh = (name: string, rim: string, look: MeshPhysicalMaterialParameters, code = ''): MeshPhysicalMaterial =>
  once(`flesh-${name}`, () =>
    edit(new MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, ...look }), `flesh-${name}`, {
      vertex: ['varying vec2 vAt; varying vec3 vPart;', 'vAt = uv; vPart = position;'],
      head: `varying vec2 vAt; varying vec3 vPart; ${NOISE}`,
      color: code,
      normal: `totalEmissiveRadiance += vec3(${rim}) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);`,
    }),
  )
