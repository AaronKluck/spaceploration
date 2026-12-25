import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DataTexture,
  DataUtils,
  DoubleSide,
  Group,
  HalfFloatType,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RedFormat,
  Vector3,
  type Texture,
} from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { quality } from '../core/quality'
import { bakeFlat } from './bake'
import { grain, solid } from './paint'
import { clock, edit, NOISE } from './shading'

const SIZE = 90
const SEA_LEVEL = -0.72
const GRASS = { low: '#22591c', high: '#7fae2f', tall: 0.2, blades: 90_000, lightBlades: 14_000 }
const LEAF = { dark: '#1f5a24', bright: '#71a52f', count: 5200, lightCount: 1300 }
const HILLS = [[-13, -13, 4.2, 6], [-21, -5, 5, 7], [13, -15, 4.6, 6.5], [21, -9, 6, 7], [7, -21, 2.6, 5], [-6, -22, 2.4, 5], [18, 4, 2.6, 5], [-18, 6, 2.4, 5]]
const TREES = [[5.4, -5, 1.25], [7.2, -4, 0.95], [-6.6, -5.2, 1.1], [8.6, -7.4, 1.4], [-8.4, -3.6, 0.85], [-11, -9, 1.2], [12, -10, 1.25], [10.5, -3.2, 1.05], [-10.4, -5.8, 1.3]]
const LUMPS = [[0, 1.55, 0, 0.66], [-0.42, 1.25, 0.12, 0.46], [0.44, 1.3, -0.08, 0.48], [0.1, 1.2, 0.38, 0.42], [-0.12, 1.98, -0.05, 0.42]]

const perlin = new ImprovedNoise()
const random = Math.random

/** A green island in the sea, flat in the middle for the launch pad. */
export function island(): Group {
  const g = new Group()
  const heights = heightPicture()
  const soil = soilPicture(heights)
  const first = tree()
  g.add(land(soil), sea(heights), grass(soil))
  for (const [x, z, s] of TREES) {
    const t = first.clone()
    t.position.set(x, heightAt(x, z) - 0.05, z)
    t.scale.setScalar(s)
    t.rotation.y = x * 3
    g.add(t)
  }
  return g
}

/** Flat around the pad, hills behind, and a beach where the island ends. */
function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const wobble = perlin.noise(x * 0.16, 3.3, z * 0.16)
  let h = -1.6 * MathUtils.smoothstep(r + wobble * 5, 19, 27)
  for (const [hx, hz, tall, wide] of HILLS) h += tall * 0.68 * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / wide ** 2)
  return (h + wobble * 0.22) * MathUtils.smoothstep(r, 3.4, 11)
}

function heightPicture(): Texture {
  const n = 256
  const data = new Uint16Array(n * n)
  const at = (i: number) => ((i + 0.5) / n - 0.5) * SIZE
  for (let i = 0; i < n * n; i++) data[i] = DataUtils.toHalfFloat(heightAt(at(i % n), at(Math.floor(i / n))))
  const texture = new DataTexture(data, n, n, RedFormat, HalfFloatType)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

/** Grass and sand from above. The fourth number says how sunny the grass is, for the blades. */
const soilPicture = (heights: Texture): Texture =>
  bakeFlat(
    `
    vec2 p = (at - 0.5) * ${SIZE}.0;
    float patches = fbm(vec3(p * 0.35, 1.0));
    float fine = fbm(vec3(p * 6.0, 2.0));
    float h = texture2D(heights, at).r;
    vec3 green = mix(low, high, clamp(patches * 1.5 - 0.35 + (fine - 0.5) * 0.35 + h * 0.06, 0.0, 1.0) * 0.55);
    vec3 beach = mix(vec3(0.93, 0.76, 0.47), vec3(1.0, 0.89, 0.66), fine);
    vec3 c = mix(beach, green, smoothstep(-0.42, -0.22, h + (patches - 0.5) * 0.3));
    result = vec4(c * mix(0.55, 1.0, smoothstep(2.2, 3.1, length(p))), patches);`,
    {
      uniforms: { heights: { value: heights }, low: { value: new Color(GRASS.low) }, high: { value: new Color(GRASS.high) } },
      head: 'uniform sampler2D heights; uniform vec3 low, high;',
    },
  )

function land(soil: Texture): Mesh {
  const shape = new PlaneGeometry(SIZE, SIZE, 200, 200).rotateX(-Math.PI / 2)
  const p = shape.getAttribute('position')
  const uv = shape.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)]
    p.setY(i, heightAt(x, z) - 0.02)
    uv.setXY(i, x / SIZE + 0.5, z / SIZE + 0.5)
  }
  shape.computeVertexNormals()
  const mesh = new Mesh(shape, new MeshStandardMaterial({ map: soil, roughness: 0.95 }))
  mesh.receiveShadow = true
  return mesh
}

function sea(heights: Texture): Mesh {
  const waves = grain().clone()
  const material = edit(new MeshPhysicalMaterial({ color: '#0f6aa6', roughness: 0.16, bumpMap: waves, bumpScale: 5 }), 'sea', {
    uniforms: { time: clock, heights: { value: heights } },
    vertex: ['varying vec2 vAt;', 'vAt = vec2(position.x, -position.y);'],
    head: `varying vec2 vAt; uniform float time; uniform sampler2D heights; ${NOISE}`,
    color: `
      float bottom = texture2D(heights, clamp(vAt / ${SIZE}.0 + 0.5, 0.0, 1.0)).r;
      diffuseColor.rgb = mix(vec3(0.16, 0.6, 0.64), diffuseColor.rgb, smoothstep(-0.95, -1.3, bottom));
      if (bottom > -1.2) {
        float foam = smoothstep(0.52, 0.66, noise(vec3(vAt * 2.2, time * 0.3)) * 0.6 + noise(vec3(vAt * 6.0, time * 0.4)) * 0.4 + smoothstep(-1.1, -0.8, bottom) * 0.3);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * smoothstep(-1.2, -0.95, bottom) * 0.8);
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(1800, 1800), material)
  waves.repeat.set(140, 140)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = SEA_LEVEL
  mesh.receiveShadow = true
  mesh.onBeforeRender = () => void waves.offset.set(clock.value * 0.012, clock.value * 0.008)
  return mesh
}

// ---------- Plants ----------

/** Draws only some of the copies when the game switches to light mode. */
function thinOut(mesh: InstancedMesh, lightCount: number): InstancedMesh {
  const all = mesh.count
  mesh.onBeforeRender = () => void (mesh.count = quality.light ? Math.min(all, lightCount) : all)
  return mesh
}

/** Thousands of blades that sway. Thicker near the camera. */
function grass(soil: Texture): InstancedMesh {
  const shape = new BufferGeometry()
  const w = 0.016
  shape.setAttribute('position', new BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, -w * 0.8, 0.45, 0.02, w * 0.8, 0.45, 0.02, 0, 1, 0.12]), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array(15).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  shape.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4])
  const material = edit(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.75 }), 'grass', {
    uniforms: { time: clock, soil: { value: soil }, low: { value: new Color(GRASS.low) }, high: { value: new Color(GRASS.high) } },
    vertex: [
      'uniform float time; uniform sampler2D soil; uniform vec3 low, high; varying vec3 vGreen;',
      `vec3 root = instanceMatrix[3].xyz;
      float up = position.y;
      transformed.xz += vec2(sin(time * 1.6 + root.x * 0.8 + root.z * 0.6), cos(time * 1.3 + root.x * 0.5)) * up * up * 0.16;
      float patches = textureLod(soil, root.xz / ${SIZE}.0 + 0.5, 0.0).a;
      vGreen = mix(low * 0.55, mix(low, high, clamp(patches * 1.7 - 0.25, 0.15, 1.0)), up);`,
    ],
    head: 'varying vec3 vGreen;',
    color: 'diffuseColor.rgb *= vGreen;',
    normal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.12, 0.0)).xyz);',
  })
  // Fewer blades must each be bigger to cover the ground.
  const bigger = quality.light ? 1.9 : 1
  const mesh = new InstancedMesh(shape, material, quality.light ? GRASS.lightBlades : GRASS.blades)
  const o = new Object3D()
  const shade = new Color()
  let n = 0
  while (n < mesh.count) {
    const r = 2.62 + random() ** 1.6 * 20
    const a = random() * Math.PI * 2
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const h = heightAt(x, z)
    if (h < -0.2) continue
    o.position.set(x, h - 0.03, z)
    o.rotation.set((random() - 0.5) * 0.5, random() * 7, (random() - 0.5) * 0.5)
    o.scale.set((1 + r * 0.05) * bigger, GRASS.tall * (0.5 + random() * 0.8) * MathUtils.smoothstep(r, 2.3, 4.5) + 0.04, 1)
    o.updateMatrix()
    mesh.setMatrixAt(n, o.matrix)
    mesh.setColorAt(n++, shade.setScalar(0.85 + random() * 0.3))
  }
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return thinOut(mesh, GRASS.lightBlades * 2)
}

function tree(): Group {
  const g = new Group()
  const trunk = new CylinderGeometry(0.09, 0.17, 1.1, 20, 4).translate(0, 0.5, 0)
  g.add(solid(trunk, new MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.9, bumpMap: grain(), bumpScale: 4 })), crown(), leaves())
  return g
}

/** The dark inside of the treetop, seen between the leaves. */
function crown(): Mesh {
  const v = new Vector3()
  const lumps = LUMPS.map(([x, y, z, r]) => {
    const lump = mergeVertices(new IcosahedronGeometry(r, 5).deleteAttribute('normal').deleteAttribute('uv'))
    const p = lump.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      v.multiplyScalar(0.9 * (1 + perlin.noise(v.x * 3.4 + x * 9, v.y * 3.4 + y, v.z * 3.4) * 0.22))
      p.setXYZ(i, v.x + x, v.y + y, v.z + z)
    }
    lump.computeVertexNormals()
    return lump
  })
  return solid(mergeGeometries(lumps), new MeshStandardMaterial({ color: new Color(LEAF.dark).multiplyScalar(0.75), roughness: 0.85 }))
}

/** Loose leaves all over the treetop. They are lit as if it were one soft ball. */
function leaves(): InstancedMesh {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 0.024, 0.04, 0.01, 0, 0.095, 0, -0.024, 0.04, 0.01]), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3))
  shape.setIndex([0, 1, 2, 0, 2, 3])
  const material = edit(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.7 }), 'leaves', {
    uniforms: { time: clock },
    vertex: [
      'uniform float time; varying vec3 vOut;',
      `vec3 root = instanceMatrix[3].xyz;
      vOut = normalize(normalMatrix * (root - vec3(0.0, 1.3, 0.0)));
      transformed.x += sin(time * 2.0 + root.x * 9.0 + root.y * 7.0) * position.y * 0.12;`,
    ],
    head: 'varying vec3 vOut;',
    normal: 'normal = normalize(vOut);',
  })
  const bigger = quality.light ? 1.9 : 1
  const mesh = new InstancedMesh(shape, material, quality.light ? LEAF.lightCount : LEAF.count)
  const o = new Object3D()
  const out = new Vector3()
  const [dark, bright, c] = [new Color(LEAF.dark), new Color(LEAF.bright), new Color()]
  for (let i = 0; i < mesh.count; i++) {
    const [x, y, z, r] = LUMPS[i % LUMPS.length]
    out.randomDirection()
    o.position.set(x, y, z).addScaledVector(out, r * (0.86 + random() * 0.2))
    o.lookAt(o.position.clone().add(out).add(new Vector3(random() - 0.5, random() - 0.2, random() - 0.5)))
    o.rotateZ(random() * 7)
    o.scale.setScalar((0.8 + random() * 0.9) * bigger)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, c.copy(dark).lerp(bright, MathUtils.clamp((o.position.y - 0.9) / 1.5 + (random() - 0.5) * 0.6, 0, 1)))
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
