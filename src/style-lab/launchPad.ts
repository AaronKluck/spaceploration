import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { edit, NOISE, noiseTexture, paint, time } from './kit'
import type { Look } from './looks'
import { drum, RocketKit, solid } from './rocket'

const perlin = new ImprovedNoise()
const HILLS = [[-13, -13, 4.2, 6], [-21, -5, 5, 7], [13, -15, 4.6, 6.5], [21, -9, 6, 7], [7, -21, 2.6, 5], [-6, -22, 2.4, 5], [18, 4, 2.6, 5], [-18, 6, 2.4, 5]]
const TREES = [[5.4, -5, 1.25], [7.2, -4, 0.95], [-6.6, -5.2, 1.1], [8.6, -7.4, 1.4], [-8.4, -3.6, 0.85], [-11, -9, 1.2], [12, -10, 1.25], [10.5, -3.2, 1.05], [-10.4, -5.8, 1.3]]
const PAD = 2.35

let seed = 7
const random = (): number => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** Flat around the pad, hills behind, and a beach where the island ends. */
function heightAt(look: Look, x: number, z: number): number {
  const r = Math.hypot(x, z)
  const wobble = perlin.noise(x * 0.16, 3.3, z * 0.16)
  let h = -1.6 * MathUtils.smoothstep(r + wobble * 5, 19, 27)
  for (const [hx, hz, tall, wide] of HILLS) h += tall * look.hills * 0.62 * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / wide ** 2)
  const flat = MathUtils.smoothstep(r, 3.4, 11)
  return h * flat + wobble * 0.22 * flat
}

export function launchPad(look: Look): Group {
  seed = 7
  const g = new Group()
  g.add(land(look), sea(look), pad(look), tower(look))
  for (const [x, z, s] of TREES) {
    const t = tree(look)
    t.position.set(x, heightAt(look, x, z) - 0.05, z)
    t.scale.setScalar(s)
    t.rotation.y = x * 3
    g.add(t)
  }
  if (look.grass.blades) g.add(grass(look))
  const rocket = new RocketKit(look).rocket()
  rocket.position.y = 0.3
  g.add(rocket)
  return g
}

function land(look: Look): Mesh {
  const shape = new PlaneGeometry(90, 90, 260, 260).rotateX(-Math.PI / 2)
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(look, p.getX(i), p.getZ(i)) - 0.02)
  shape.computeVertexNormals()
  const material = edit(new MeshStandardMaterial({ roughness: 0.95 }), `land-${look.id}`, {
    uniforms: { low: { value: new Color(look.grass.low) }, high: { value: new Color(look.grass.high) }, bladed: { value: look.grass.blades ? 1 : 0 } },
    vertex: ['varying vec3 vAt;', 'vAt = position;'],
    head: `varying vec3 vAt; uniform vec3 low, high; uniform float bladed; ${NOISE}`,
    color: `
      float patches = fbm(vec3(vAt.xz * 0.35, 1.0));
      float fine = fbm(vec3(vAt.xz * 6.0, 2.0));
      vec3 green = mix(low, high, clamp(patches * 1.5 - 0.35 + (fine - 0.5) * 0.35 + vAt.y * 0.06, 0.0, 1.0) * mix(0.9, 0.55, bladed));
      vec3 beach = mix(vec3(0.93, 0.76, 0.47), vec3(1.0, 0.89, 0.66), fine);
      diffuseColor.rgb = mix(beach, green, smoothstep(-0.42, -0.22, vAt.y + (patches - 0.5) * 0.3));
      diffuseColor.rgb *= mix(0.55, 1.0, smoothstep(2.2, 3.1, length(vAt.xz)));`,
  })
  const mesh = new Mesh(shape, material)
  mesh.receiveShadow = true
  mesh.castShadow = true
  return mesh
}

function sea(look: Look): Mesh {
  const waves = noiseTexture(512, 6, 5)
  waves.repeat.set(70, 70)
  const material = edit(new MeshPhysicalMaterial({ color: look.sea, roughness: 0.16, bumpMap: waves, bumpScale: look.id === 'a' ? 1.5 : 5 }), `sea-${look.id}`, {
    uniforms: { time },
    vertex: ['varying vec3 vAt;', 'vAt = position;'],
    head: `varying vec3 vAt; uniform float time; ${NOISE}`,
    color: `
      float shore = length(vAt.xy) + (noise(vec3(vAt.xy * 0.16, 3.3)) - 0.5) * 5.0;
      diffuseColor.rgb = mix(vec3(0.25, 0.78, 0.8), diffuseColor.rgb, smoothstep(22.0, 40.0, shore));
      float foam = smoothstep(0.62, 0.72, fbm(vec3(vAt.xy * 1.4, time * 0.15)) + smoothstep(26.0, 22.0, shore) * 0.25);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), foam * smoothstep(28.0, 23.0, shore) * 0.8);`,
  })
  const mesh = new Mesh(new PlaneGeometry(900, 900), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -0.72
  mesh.receiveShadow = true
  mesh.onBeforeRender = () => void waves.offset.set(time.value * 0.012, time.value * 0.008)
  return mesh
}

// ---------- The pad ----------

function padTop(look: Look): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const real = look.id === 'c'
  c.translate(1024, 1024)
  c.fillStyle = look.id === 'a' ? '#dfe3ea' : '#c9c8c6'
  c.fillRect(-1024, -1024, 2048, 2048)
  if (!real && look.id !== 'a') c.filter = 'none'
  if (look.id !== 'a') {
    for (let i = 0; i < 9000; i++) {
      const v = 150 + random() * 95
      c.fillStyle = `rgba(${v}, ${v}, ${v - 4}, 0.16)`
      c.beginPath()
      c.arc((random() - 0.5) * 2048, (random() - 0.5) * 2048, 2 + random() * 26, 0, 7)
      c.fill()
    }
    c.strokeStyle = 'rgba(70, 72, 82, 0.5)'
    c.lineWidth = 5
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.39
      c.beginPath()
      c.moveTo(Math.cos(a) * 430, Math.sin(a) * 430)
      c.lineTo(Math.cos(a) * 1024, Math.sin(a) * 1024)
      c.stroke()
    }
  }
  const ring = (r: number, w: number, color: string) => {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  ring(720, 62, look.colors.yellow)
  if (real) {
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i % 2 ? '#2b2e36' : look.colors.yellow
      c.beginPath()
      c.arc(0, 0, 985, (i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2)
      c.arc(0, 0, 905, ((i + 1) / 48) * Math.PI * 2, (i / 48) * Math.PI * 2, true)
      c.fill()
    }
  } else ring(800, 14, look.colors.white)
  // Scorch marks and the shade under the engine.
  const soot = c.createRadialGradient(0, 0, 40, 0, 0, 620)
  soot.addColorStop(0, `rgba(30, 28, 36, ${look.id === 'a' ? 0.45 : 0.85})`)
  soot.addColorStop(0.45, `rgba(40, 38, 46, ${look.id === 'a' ? 0.14 : 0.35})`)
  soot.addColorStop(1, 'rgba(40, 38, 46, 0)')
  c.fillStyle = soot
  c.fillRect(-1024, -1024, 2048, 2048)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  return texture
}

function pad(look: Look): Group {
  const g = new Group()
  const side = paint(look, look.id === 'a' ? '#cfd5df' : '#b4b3b1')
  g.add(solid(drum(PAD, 0, 0.3, 0.05, 128), side), solid(drum(PAD + 0.22, -0.2, 0.12, 0.04, 128), side))
  const top = solid(new CircleGeometry(PAD - 0.05, 128).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map: padTop(look), roughness: look.id === 'a' ? 0.5 : 0.88 }))
  top.position.y = 0.302
  top.castShadow = false
  g.add(top)
  // Clamps that hold the rocket up.
  for (let i = 0; i < 4; i++) {
    const clamp = new Group()
    clamp.add(
      solid(new BoxGeometry(0.16, 0.34, 0.12).translate(0.62, 0.45, 0), paint(look, look.colors.metal, { metal: true })),
      solid(new BoxGeometry(0.26, 0.08, 0.2).translate(0.64, 0.33, 0), paint(look, look.colors.yellow)),
    )
    clamp.rotation.y = (i * Math.PI) / 2
    clamp.scale.setScalar(look.id === 'a' ? 0 : 1)
    if (look.id !== 'a') g.add(clamp)
  }
  return g
}

/** The red tower: posts, cross-bracing, floors and an arm that reaches the cabin. */
function tower(look: Look): Group {
  const g = new Group()
  const red = paint(look, look.colors.red)
  const pale = paint(look, look.id === 'c' ? look.colors.metal : look.colors.white, { metal: look.id === 'c' })
  const W = 0.46
  const FLOORS = 6
  const TALL = 0.98
  const bar = (a: Vector3, b: Vector3, thick: number, material = red) => {
    const m = solid(new CylinderGeometry(thick, thick, a.distanceTo(b), look.id === 'a' ? 16 : 10), material)
    m.position.copy(a).lerp(b, 0.5)
    m.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    g.add(m)
  }
  const corners = [[-W, -W], [W, -W], [W, W], [-W, W]]
  for (const [x, z] of corners) bar(new Vector3(x, 0, z), new Vector3(x, FLOORS * TALL, z), 0.055)
  for (let f = 1; f <= FLOORS; f++) {
    const y = f * TALL
    g.add(solid(new BoxGeometry(W * 2 + 0.16, 0.05, W * 2 + 0.16).translate(0, y, 0), pale))
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4]
      const up = (f + i) % 2 === 0
      bar(new Vector3(x, up ? y - TALL : y, z), new Vector3(nx, up ? y : y - TALL, nz), 0.022)
      if (look.id === 'c') bar(new Vector3(x, y + 0.3, z), new Vector3(nx, y + 0.3, nz), 0.012, pale)
    })
  }
  // The walkway to the cabin door, with a railing on each side. It turns to face the rocket.
  const arm = new Group()
  arm.add(solid(new BoxGeometry(2, 0.07, 0.42).translate(1.4, 0, 0), pale))
  for (const z of [-0.2, 0.2]) {
    arm.add(solid(new BoxGeometry(2, 0.035, 0.035).translate(1.4, 0.34, z), red))
    for (let x = 0.45; x < 2.5; x += 0.48) arm.add(solid(new BoxGeometry(0.03, 0.34, 0.03).translate(x, 0.17, z), red))
  }
  arm.position.y = 3 * TALL + 0.05
  arm.rotation.y = -0.3
  g.add(arm)
  bar(new Vector3(0, FLOORS * TALL, 0), new Vector3(0, FLOORS * TALL + 1.1, 0), 0.03, pale)
  g.position.set(-2.95, 0, -0.9)
  return g
}

// ---------- Plants ----------

function tree(look: Look): Group {
  const g = new Group()
  const bark = new MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.9 })
  g.add(solid(new CylinderGeometry(0.09, 0.17, 1.1, 20, 4).translate(0, 0.5, 0), bark))
  const lumps = [[0, 1.55, 0, 0.66], [-0.42, 1.25, 0.12, 0.46], [0.44, 1.3, -0.08, 0.48], [0.1, 1.2, 0.38, 0.42], [-0.12, 1.98, -0.05, 0.42]]
  const crown = edit(new MeshStandardMaterial({ roughness: 0.85 }), `crown-${look.id}`, {
    uniforms: { leaf: { value: new Color(look.trees.leaf) }, tip: { value: new Color(look.trees.light) } },
    vertex: ['varying vec3 vAt;', 'vAt = position;'],
    head: `varying vec3 vAt; uniform vec3 leaf, tip; ${NOISE}`,
    color: `diffuseColor.rgb = mix(leaf * ${look.trees.leaves ? '0.5' : '0.85'}, tip, smoothstep(0.9, 2.3, vAt.y + (fbm(vAt * 5.0) - 0.5) * 0.7) * ${look.trees.leaves ? '0.5' : '0.8'});`,
  })
  for (const [x, y, z, r] of lumps) {
    const lump = mergeVertices(new IcosahedronGeometry(r, look.trees.leaves ? 5 : 12).deleteAttribute('normal').deleteAttribute('uv'))
    const p = lump.getAttribute('position')
    const v = new Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      const bump = 1 + perlin.noise(v.x * 3.4 + x * 9, v.y * 3.4 + y, v.z * 3.4) * (look.trees.leaves ? 0.22 : 0.16)
      v.multiplyScalar(look.trees.leaves ? bump * 0.9 : bump)
      p.setXYZ(i, v.x + x, v.y + y, v.z + z)
    }
    lump.computeVertexNormals()
    g.add(solid(lump, crown))
  }
  if (look.trees.leaves) g.add(leaves(look, lumps))
  return g
}

/** Loose leaves all over the crown. They are lit as if the crown were one soft ball. */
function leaves(look: Look, lumps: number[][]): InstancedMesh {
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 0.024, 0.04, 0.01, 0, 0.095, 0, -0.024, 0.04, 0.01]), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3))
  shape.setIndex([0, 1, 2, 0, 2, 3])
  const material = edit(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.7 }), 'leaves', {
    uniforms: { time },
    vertex: ['uniform float time; varying vec3 vOut;', 'vec3 root = instanceMatrix[3].xyz; vOut = normalize(normalMatrix * (root - vec3(0.0, 1.3, 0.0))); transformed.x += sin(time * 2.0 + root.x * 9.0 + root.y * 7.0) * position.y * 0.12;'],
    head: 'varying vec3 vOut;',
    normal: 'normal = normalize(vOut);',
  })
  const mesh = new InstancedMesh(shape, material, look.trees.leaves)
  const o = new Object3D()
  const dir = new Vector3()
  const [dark, light, c] = [new Color(look.trees.leaf), new Color(look.trees.light), new Color()]
  for (let i = 0; i < look.trees.leaves; i++) {
    const [x, y, z, r] = lumps[i % lumps.length]
    dir.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize()
    o.position.set(x, y, z).addScaledVector(dir, r * (0.86 + random() * 0.2))
    o.lookAt(o.position.clone().add(dir).add(new Vector3(random() - 0.5, random() - 0.2, random() - 0.5)))
    o.rotateZ(random() * 7)
    o.scale.setScalar(0.8 + random() * 0.9)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, c.copy(dark).lerp(light, MathUtils.clamp((o.position.y - 0.9) / 1.5 + (random() - 0.5) * 0.6, 0, 1)))
  }
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Thousands of blades that sway. Thicker near the camera. */
function grass(look: Look): InstancedMesh {
  const shape = new BufferGeometry()
  const w = 0.016
  shape.setAttribute('position', new BufferAttribute(new Float32Array([-w, 0, 0, w, 0, 0, -w * 0.8, 0.45, 0.02, w * 0.8, 0.45, 0.02, 0, 1, 0.12]), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array(15).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  shape.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4])
  const material = edit(new MeshStandardMaterial({ side: DoubleSide, roughness: 0.75 }), `grass-${look.id}`, {
    uniforms: { time, low: { value: new Color(look.grass.low) }, high: { value: new Color(look.grass.high) } },
    vertex: [
      'uniform float time; varying float vUp; varying vec3 vRoot;',
      'vRoot = instanceMatrix[3].xyz; vUp = position.y; transformed.xz += vec2(sin(time * 1.6 + vRoot.x * 0.8 + vRoot.z * 0.6), cos(time * 1.3 + vRoot.x * 0.5)) * position.y * position.y * 0.16;',
    ],
    head: `varying float vUp; varying vec3 vRoot; uniform vec3 low, high; ${NOISE}`,
    color: 'float patches = fbm(vec3(vRoot.xz * 0.35, 1.0)); diffuseColor.rgb *= mix(low * 0.55, mix(low, high, clamp(patches * 1.7 - 0.25, 0.15, 1.0)), vUp);',
    normal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.12, 0.0)).xyz);',
  })
  const mesh = new InstancedMesh(shape, material, look.grass.blades)
  const o = new Object3D()
  const c = new Color()
  let n = 0
  while (n < look.grass.blades) {
    const r = 2.62 + random() ** 1.6 * 20
    const a = random() * Math.PI * 2
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
    const h = heightAt(look, x, z)
    if (h < -0.2) continue
    o.position.set(x, h - 0.03, z)
    o.rotation.set((random() - 0.5) * 0.5, random() * 7, (random() - 0.5) * 0.5)
    o.scale.set(1 + r * 0.05, look.grass.tall * (0.5 + random() * 0.8) * MathUtils.smoothstep(r, 2.3, 4.5) + 0.04, 1)
    o.updateMatrix()
    mesh.setMatrixAt(n, o.matrix)
    mesh.setColorAt(n++, c.setScalar(0.85 + random() * 0.3))
  }
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}
