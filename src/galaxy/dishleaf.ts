import { BufferAttribute, CatmullRomCurve3, DoubleSide, InstancedMesh, LatheGeometry, MathUtils, MeshPhysicalMaterial, Object3D, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { clock, edit, NOISE } from '../world/shading'

export interface Plant {
  at: Vector3
  size: number
}

/** Where the leaves of a plant are, how big, and their stems start at the ground. */
const LEAVES: [x: number, y: number, z: number, size: number][] = [[0, 1.45, 0, 0.6], [-0.55, 0.86, 0.12, 0.38], [0.5, 1.02, 0.16, 0.32]]
/** All leaves look a bit up, to the star. */
const UP = 0.16

/** Shiny black plants, about 2 tall. Every leaf is a dish that looks at the star, and folds up in the dark. */
export class Dishleaves {
  readonly mesh: InstancedMesh
  private readonly fold = { value: 0 }
  /** They fold up while this is true. */
  isDark = false

  /** `star` is where they all look. */
  constructor(plants: Plant[], star: Vector3) {
    this.mesh = new InstancedMesh(once('dishleaf', plantShape), this.skin(), plants.length)
    const one = new Object3D()
    plants.forEach(({ at, size }, i) => {
      one.position.copy(at)
      one.rotation.y = Math.atan2(star.x - at.x, star.z - at.z)
      one.scale.setScalar(size)
      one.updateMatrix()
      this.mesh.setMatrixAt(i, one.matrix)
    })
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
  }

  update(dt: number): void {
    this.fold.value = MathUtils.clamp(this.fold.value + (this.isDark ? dt / 1.1 : -dt / 2), 0, 1)
  }

  private skin(): MeshPhysicalMaterial {
    return edit(new MeshPhysicalMaterial({ color: '#0d0716', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.12, side: DoubleSide }), 'dishleaf', {
      uniforms: { fold: this.fold, clock },
      vertex: [
        'attribute vec4 leaf; uniform float fold, clock; varying vec3 vLeaf; varying vec2 vAt;',
        `vAt = uv;
        vec3 root = instanceMatrix[3].xyz;
        float late = fract(sin(dot(root.xz, vec2(12.9, 78.2)) + leaf.x * 9.0) * 437.5) * 0.65;
        float shut = smoothstep(late, late + 0.35, fold);
        vec3 toStar = vec3(0.0, ${Math.sin(UP).toFixed(4)}, ${Math.cos(UP).toFixed(4)});
        vec3 part = position - leaf.xyz;
        float along = dot(part, toStar);
        vec3 aside = part - toStar * along;
        vLeaf = vec3(length(aside) / max(leaf.w, 0.001), leaf.w > 0.0 ? 1.0 : 0.0, shut);
        if (leaf.w > 0.0) transformed = leaf.xyz + aside * (1.0 - shut * 0.78) + toStar * (along + length(aside) * shut * 0.85);
        transformed.x += sin(clock * 1.1 + root.x * 2.0 + root.z) * 0.025 * position.y;`,
      ],
      head: `varying vec3 vLeaf; varying vec2 vAt; ${NOISE}`,
      color: `
        float veins = smoothstep(0.42, 0.5, abs(fract(vAt.x * 13.0) - 0.5)) * vLeaf.x + smoothstep(0.44, 0.5, abs(fract(vLeaf.x * 4.0) - 0.5)) * 0.35;
        float rim = smoothstep(0.86, 1.0, vLeaf.x);
        // The star shines through them a bit, from behind.
        vec3 through = mix(vec3(0.42, 0.03, 0.2), vec3(1.0, 0.2, 0.16), rim) * (veins * 0.5 + rim * 0.85 + 0.05);
        totalEmissiveRadiance += through * vLeaf.y * (1.0 - vLeaf.z * 0.75);
        diffuseColor.rgb = mix(mix(vec3(0.1, 0.03, 0.09), vec3(0.3, 0.08, 0.16), step(0.5, fract(vAt.y * 9.0))), diffuseColor.rgb, vLeaf.y);`,
    })
  }
}

/** Three stems, and a dish on each. `leaf` holds the middle of the dish and its size, or 0 for a stem. */
function plantShape(): BufferGeometry {
  const [round, deep] = quality.light ? [26, 7] : [44, 11]
  return mergeGeometries(
    LEAVES.flatMap(([x, y, z, size]) => {
      const line = Array.from({ length: deep + 1 }, (_, i) => new Vector2((i / deep) * size + 0.0001, (i / deep) ** 2 * size * 0.34))
      const dish = new LatheGeometry(line, round).rotateX(Math.PI / 2 - UP).translate(x, y, z)
      const way = new CatmullRomCurve3([new Vector3(x * 0.1, -0.15, 0), new Vector3(x * 0.25, y * 0.4, z - 0.02), new Vector3(x * 0.95, y * 0.72, z - 0.1), new Vector3(x, y, z)])
      const stem = new TubeGeometry(way, 10, 0.026 + size * 0.03, 7)
      return [marked(dish, [x, y, z, size]), marked(stem, [0, 0, 0, 0])]
    }),
  )
}

function marked(shape: BufferGeometry, leaf: number[]): BufferGeometry {
  const { count } = shape.getAttribute('position')
  return shape.setAttribute('leaf', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => leaf).flat()), 4))
}
