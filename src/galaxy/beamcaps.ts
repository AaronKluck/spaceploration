import { CatmullRomCurve3, DoubleSide, Group, LatheGeometry, MathUtils, Mesh, MeshPhysicalMaterial, Vector2, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { edit } from '../world/shading'
import { flesh } from './flesh'
import { Noodle } from './noodle'

const opened = { value: 0 }

/** x, z, how tall, and how wide the cap is. */
const CAPS: [number, number, number, number][] = [[0, 0, 1.15, 1], [0.48, 0.22, 0.72, 0.72], [-0.45, 0.16, 0.85, 0.8], [0.2, 0.5, 0.42, 0.5], [-0.3, 0.52, 0.34, 0.42], [0.62, -0.2, 0.98, 0.7], [-0.7, -0.22, 0.55, 0.55]]

/**
 * Made-up living things that eat light. They mix a black mold, a trumpet mushroom, a sea anemone and a solar panel. In the
 * dark they are shut like buds, and when the beam comes, they open wide and turn to it.
 */
export class Beamcaps {
  readonly group = new Group()
  /** 1 while the beam is here. */
  light = 0
  private readonly caps: { cup: Mesh; stem: Noodle; open: number }[]
  private time = 0

  constructor() {
    this.caps = CAPS.map(() => {
      const cup = new Mesh(once('beamcap-cup', cupShape), cupSkin())
      cup.castShadow = true
      return { cup, stem: new Noodle(12, 9, (t) => 0.06 - 0.03 * t + 0.03 * Math.exp(-t * 14), flesh('beamcap-stem', '0.5, 0.4, 0.9', { color: '#1c1630', roughness: 0.6 }, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.35, 0.16, 0.42), step(0.7, fract(vAt.y * 8.0)) * 0.7);')), open: 0 }
    })
    this.group.add(...this.caps.flatMap(({ cup, stem }) => [cup, stem.mesh]))
  }

  update(dt: number): void {
    this.time += dt * (calm.matches ? 0.3 : 1)
    this.caps.forEach((cap, i) => {
      const [x, z, tall, wide] = CAPS[i]
      cap.open = MathUtils.damp(cap.open, this.light, 3.2 - i * 0.25, dt)
      const [o, sway] = [cap.open, Math.sin(this.time * 1.1 + i * 1.8) * 0.05]
      const high = tall * (0.78 + o * 0.22)
      const bend = (t: number, out: Vector3): Vector3 => out.set(x + sway * t * t, high * t, z - Math.sin(t * 1.6) * 0.05)
      cap.stem.bend(bend)
      bend(1, cap.cup.position)
      // Toward the pulsar when it is open, and hanging when it is shut.
      cap.cup.rotation.set(MathUtils.lerp(0.5, 0.42, o), 0, sway * 3 + (i % 2 ? -0.16 : 0.16) * (1 - o))
      const across = wide * MathUtils.lerp(0.42, 1.25, o)
      cap.cup.scale.set(across, wide * MathUtils.lerp(1.25, 0.8, o), across)
    })
    opened.value = this.caps[0].open
  }
}

/** A trumpet with a curled edge and many folds. */
function cupShape(): LatheGeometry {
  const line = [[0.03, -0.04], [0.07, 0.06], [0.16, 0.17], [0.3, 0.25], [0.43, 0.28], [0.49, 0.25]].map(([x, y]) => new Vector3(x, y))
  const shape = new LatheGeometry(new CatmullRomCurve3(line).getPoints(20).map(({ x, y }) => new Vector2(x, y)), 90)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    const far = Math.hypot(x, z)
    const fold = Math.sin(Math.atan2(z, x) * 15) * 0.05 * (far / 0.49) ** 2
    p.setXYZ(i, x * (1 + fold), y + fold * 0.7, z * (1 + fold))
  }
  shape.computeVertexNormals()
  return shape
}

/** Black outside, and glowing folds inside. */
const cupSkin = (): MeshPhysicalMaterial =>
  once('beamcap-skin', () =>
    edit(new MeshPhysicalMaterial({ color: '#221a3d', roughness: 0.5, clearcoat: 0.3, side: DoubleSide }), 'beamcap', {
      uniforms: { opened },
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: 'varying vec3 vPart; uniform float opened;',
      color: `
        float far = length(vPart.xz) / 0.49;
        float rib = smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(atan(vPart.z, vPart.x) * 45.0));
        vec3 shine = mix(vec3(0.1, 0.95, 0.75), vec3(1.0, 0.25, 0.7), smoothstep(0.3, 1.0, far));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.03, 0.14), rib * 0.6);
        if (!gl_FrontFacing) totalEmissiveRadiance += shine * (0.15 + opened * 0.8) * (0.3 + rib * 0.7);`,
      normal: 'totalEmissiveRadiance += vec3(0.4, 0.25, 0.8) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * 0.6;',
    }),
  )
