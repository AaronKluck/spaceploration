import { Mesh, MeshPhysicalMaterial, SphereGeometry, type Texture } from 'three'
import { once } from '../core/once'
import { bakeBall } from './bake'
import { edit } from './shading'

/** Just above the highest mountains. */
export const VEIL_SIZE = 1.035

/** Long streaks of cloud, swept back from the middle toward both ends. */
const clouds = (): Texture =>
  once('veil', () =>
    bakeBall(`
      float swept = d.y + 0.35 * d.y * d.y * sin(atan(d.z, d.x) * 2.0);
      vec3 streak = vec3(d.x * 1.3, swept * 6.0, d.z * 1.3) + (fbm(d * 2.2) - 0.5) * 2.4;
      float n = fbm(streak) + (fbm(streak * vec3(3.0, 4.0, 3.0)) - 0.5) * 0.3;
      result.rgb = mix(vec3(0.78, 0.55, 0.28), vec3(1.0, 0.91, 0.7), smoothstep(0.3, 0.64, n));`),
  )

/** Clouds so thick that they hide the ground. Radar wipes them away from left to right. */
export class Veil {
  private readonly open = { value: 0 }
  readonly mesh = new Mesh(once('veil-ball', () => new SphereGeometry(VEIL_SIZE, 96, 64)), this.paint())

  constructor() {
    this.mesh.renderOrder = 1
  }

  /** From 0, all covered, to 1, all clear. */
  clear(amount: number): void {
    this.open.value = amount
    this.mesh.visible = amount < 1
  }

  private paint(): MeshPhysicalMaterial {
    const material = new MeshPhysicalMaterial({ map: clouds(), transparent: true, roughness: 1 })
    return edit(material, 'veil', {
      uniforms: { open: this.open },
      vertex: ['varying float vAcross;', 'vAcross = normalize(mat3(modelMatrix) * position).x;'],
      head: 'uniform float open; varying float vAcross;',
      color: `
        float ahead = vAcross - mix(-1.1, 1.1, open);
        if (ahead < 0.0) discard;
        diffuseColor.rgb = mix(vec3(0.5, 4.0, 3.0), diffuseColor.rgb, smoothstep(0.02, 0.07, ahead));`,
    })
  }
}
