import { Mesh, MeshPhysicalMaterial, PlaneGeometry, Vector4 } from 'three'
import { grain } from '../world/paint'
import { edit, NOISE } from '../world/shading'

/** The most things on one garden that throw a shadow. */
const MOST = 9

/** What throws a shadow, in squares from the middle. `long` can be between two whole numbers while it grows. */
export interface Caster {
  x: number
  z: number
  long: number
  isRock: boolean
  /** 1 is a real shadow, and less is only a hint of one. */
  strength: number
}

/**
 * The ground with its squares. It draws the shadows itself, because he has to see exactly which squares they cover. In the
 * shadow of the golden sun there is only red light left, and the other way around. Where two shadows cross, it is dark.
 */
export class GardenGround {
  readonly mesh: Mesh
  private readonly casters = Array.from({ length: MOST }, () => new Vector4(0, 0, 0, 0))
  private readonly size = { value: 4 }

  constructor() {
    const material = edit(new MeshPhysicalMaterial({ color: '#cbb6d9', roughness: 0.95, bumpMap: grain(), bumpScale: 2 }), 'garden-ground', {
      uniforms: { casters: { value: this.casters }, size: this.size },
      vertex: ['varying vec2 vAt;', 'vAt = position.xz;'],
      head: `varying vec2 vAt; uniform vec4 casters[${MOST}]; uniform float size; ${NOISE}
        // One round blot for every tier of a tree, with its trunk between them. A rock throws one wide shadow.
        float blot(float along, float aside, float tall, float isRock) {
          if (tall < 0.02) return 0.0;
          float soft = 0.035;
          if (isRock > 0.5) return smoothstep(0.42 + soft, 0.42 - soft, length(vec2(along - clamp(along, 0.0, tall), aside)));
          float trunk = smoothstep(0.07 + soft, 0.07 - soft, abs(aside)) * step(0.0, along) * step(along, tall);
          float tiers = ceil(tall - 0.01);
          for (float i = 1.0; i <= 3.0; i++) {
            if (i > tiers) break;
            float r = 0.44 * min(1.0, tall / tiers + 0.1);
            trunk = max(trunk, smoothstep(r + soft, r - soft, length(vec2(along - i * tall / tiers, aside))));
          }
          return trunk;
        }`,
      color: `
        vec2 cell = vAt + size / 2.0;
        vec2 edge = abs(fract(cell) - 0.5);
        float inside = step(0.0, cell.x) * step(0.0, cell.y) * step(cell.x, size) * step(cell.y, size);
        float square = smoothstep(0.485, 0.455, length(max(edge - 0.3, 0.0)) + 0.3) * inside;
        float check = mod(floor(cell.x) + floor(cell.y), 2.0);
        diffuseColor.rgb *= 0.8 + 0.3 * noise(vec3(vAt * 3.0, 1.0));
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.52, 0.42, 0.6), mix(vec3(0.98, 0.83, 0.62), vec3(0.93, 0.75, 0.56), check), square);
        float gold = 0.0, red = 0.0;
        for (int i = 0; i < ${MOST}; i++) {
          vec2 far = vAt - casters[i].xy;
          float isRock = step(1.5, casters[i].w), strength = casters[i].w - 2.0 * isRock;
          gold = max(gold, blot(far.x, far.y, casters[i].z, isRock) * strength);
          red = max(red, blot(far.y, far.x, casters[i].z, isRock) * strength);
        }
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.2, 0.22), gold) * mix(vec3(1.0), vec3(0.5, 0.5, 0.2), red);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.014, 0.06), gold * red * 0.93);`,
    })
    this.mesh = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), material)
  }

  lay(size: number, margin: number): void {
    this.size.value = size
    this.mesh.geometry.dispose()
    this.mesh.geometry = new PlaneGeometry(size + margin * 2, size + margin * 2).rotateX(-Math.PI / 2)
  }

  show(casters: Caster[]): void {
    this.casters.forEach((at, i) => {
      const one = casters[i]
      if (one) at.set(one.x, one.z, one.long, one.strength + (one.isRock ? 2 : 0))
      else at.set(0, 0, 0, 0)
    })
  }
}
