import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  Points,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  BufferAttribute,
} from 'three'
import { worlds, type WorldId } from '../world/worlds'
import { edit, NOISE, time } from './kit'
import type { Look } from './looks'

const W = 1024
const H = 512
const AIR: Partial<Record<WorldId, string>> = { earth: '#5db4ff', mars: '#ffb083' }

/** The world's own rules, painted once. The shader then roughens edges and adds fine detail. */
const skins = new Map<WorldId, CanvasTexture>()
function skin(id: WorldId): CanvasTexture {
  if (skins.has(id)) return skins.get(id)!
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(W, H)
  const dir = new Vector3()
  const c = new Color()
  const rgb = { r: 0, g: 0, b: 0 }
  for (let y = 0; y < H; y++) {
    const theta = ((y + 0.5) / H) * Math.PI
    for (let x = 0; x < W; x++) {
      const phi = ((x + 0.5) / W) * Math.PI * 2
      dir.set(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta))
      const s = worlds[id].surface(dir)
      c.set(s.color).getRGB(rgb, SRGBColorSpace)
      const i = (y * W + x) * 4
      image.data.set([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255], i)
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.anisotropy = 8
  skins.set(id, texture)
  return texture
}

function ballShape(id: WorldId, relief: number): BufferGeometry {
  const g = new SphereGeometry(1, 320, 160)
  const p = g.getAttribute('position')
  const [d, near] = [new Vector3(), new Vector3()]
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize()
    let h = 0
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]])
      h += worlds[id].surface(near.set(d.x + a * 0.016, d.y + b * 0.016, d.z - a * 0.016).normalize()).height
    d.multiplyScalar(1 + (h / 9) * relief)
    p.setXYZ(i, d.x, d.y, d.z)
  }
  g.computeVertexNormals()
  const n = g.getAttribute('normal')
  const [a, b] = [new Vector3(), new Vector3()]
  for (let row = 0; row <= 160; row++) {
    const [first, last] = [row * 321, row * 321 + 320]
    a.fromBufferAttribute(n, first).add(b.fromBufferAttribute(n, last)).normalize()
    n.setXYZ(first, a.x, a.y, a.z)
    n.setXYZ(last, a.x, a.y, a.z)
  }
  return g
}

export function styledPlanet(look: Look, id: WorldId): Group {
  const { detail, relief, roughness, clearcoat, air, clouds } = look.planet
  const g = new Group()
  const material = edit(new MeshPhysicalMaterial({ map: skin(id), roughness, clearcoat, clearcoatRoughness: 0.3 }), `planet-${look.id}-${id}`, {
    uniforms: { detail: { value: detail } },
    vertex: ['varying vec3 vAt;', 'vAt = position;'],
    head: `varying vec3 vAt; uniform float detail; float wet = 0.0; ${NOISE}
      vec3 skinAt(vec3 d) {
        vec2 at = vec2(atan(d.z, -d.x) / 6.2831853, 1.0 - acos(clamp(d.y, -1.0, 1.0)) / 3.14159265);
        return textureLod(map, at, 0.0).rgb;
      }
      float bumps(vec3 d) { return fbm(d * 7.0) + fbm(d * 26.0) * 0.22; }`,
    color: `
      vec3 d = normalize(vAt);
      vec3 pull = vec3(fbm(d * 7.0), fbm(d * 7.0 + 11.0), fbm(d * 7.0 + 23.0)) - 0.5;
      pull += (vec3(fbm(d * 40.0), fbm(d * 40.0 + 5.0), fbm(d * 40.0 + 9.0)) - 0.5) * 0.35;
      d = normalize(d + pull * 0.07 * detail);
      // Average a few nearby spots so painted edges turn soft.
      vec3 sum = vec3(0.0);
      float blur = mix(0.004, 0.011, detail);
      for (int i = 0; i < 9; i++) {
        float a = float(i) * 2.4;
        float r = sqrt(float(i) / 9.0) * blur;
        sum += skinAt(normalize(d + vec3(cos(a), sin(a), cos(a * 1.7)) * r));
      }
      vec3 base = sum / 9.0;
      ${id === 'earth' ? 'wet = smoothstep(0.12, 0.3, base.b - base.r) * smoothstep(0.0, 0.2, base.b - base.g);' : ''}
      float grain = fbm(d * 16.0) - 0.5 + (fbm(d * 60.0) - 0.5) * 0.6;
      base *= 1.0 + grain * detail * mix(1.15, 0.25, wet);
      ${id === 'earth' ? 'base = mix(base, base * vec3(0.42, 0.62, 0.86), wet * detail * (0.6 + grain));' : ''}
      ${id === 'mars' ? 'base = mix(base, base * vec3(1.05, 0.86, 0.74), detail * smoothstep(0.45, 0.65, fbm(d * 3.0)));' : ''}
      diffuseColor.rgb = base;`,
    rough: 'roughnessFactor = mix(roughnessFactor, 0.46, wet);',
    normal: `
      {
        vec3 q = normalize(vAt);
        float e = 0.006;
        float here = bumps(q);
        vec3 slope = vec3(bumps(q + vec3(e, 0, 0)), bumps(q + vec3(0, e, 0)), bumps(q + vec3(0, 0, e))) - here;
        slope -= q * dot(slope, q);
        normal = normalize(normal - (mat3(viewMatrix) * mat3(spin) * slope) * (0.028 / e) * detail * (1.0 - wet));
      }`,
  })
  // The bumps need to know how the ball is turned.
  const compile = material.onBeforeCompile
  const ball = new Mesh(ballShape(id, relief), material)
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer)
    shader.uniforms.spin = { value: ball.matrixWorld }
    shader.fragmentShader = shader.fragmentShader.replace('uniform float detail;', 'uniform float detail; uniform mat4 spin;')
  }
  ball.castShadow = ball.receiveShadow = true
  g.add(ball)
  if (id === 'earth') ball.add(cloudShell(look, clouds))
  if (AIR[id]) g.add(glow(id, AIR[id]!, air))
  g.rotation.z = worlds[id].tilt
  g.userData.ball = ball
  return g
}

function cloudShell(look: Look, amount: number): Mesh {
  const material = edit(new MeshPhysicalMaterial({ color: '#ffffff', transparent: true, roughness: 1, depthWrite: false }), `clouds-${look.id}`, {
    uniforms: { time, amount: { value: amount }, detail: { value: look.planet.detail } },
    vertex: ['varying vec3 vAt;', 'vAt = position;'],
    head: `varying vec3 vAt; uniform float time, amount, detail; ${NOISE}`,
    color: `
      vec3 d = normalize(vAt);
      vec3 swirl = d * vec3(2.4, 4.2, 2.4) + (fbm(d * 3.0 + time * 0.01) - 0.5) * 2.2;
      float n = fbm(swirl) + (fbm(d * 22.0) - 0.5) * 0.35 * detail;
      diffuseColor.a = smoothstep(0.53, mix(0.6, 0.76, detail), n) * amount;`,
  })
  const mesh = new Mesh(new SphereGeometry(1.028, 128, 64), material)
  mesh.renderOrder = 1
  return mesh
}

/** Thin glowing air: a soft edge on the ball, and a halo outside it. */
function glow(id: WorldId, color: string, strength: number): Group {
  const g = new Group()
  const make = (outside: boolean) =>
    new ShaderMaterial({
      side: outside ? BackSide : FrontSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { color: { value: new Color(color) }, strength: { value: strength }, sun: { value: new Vector3(-7, 4, 7).normalize() } },
      vertexShader: 'varying vec3 vN, vE, vW; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vW = normalize(mat3(modelMatrix) * normal); vE = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
      fragmentShader: `uniform vec3 color, sun; uniform float strength; varying vec3 vN, vE, vW;
        void main() {
          float facing = abs(dot(normalize(vN), normalize(vE)));
          float day = smoothstep(-0.35, 0.6, dot(normalize(vW), sun));
          float a = ${outside ? 'pow(smoothstep(0.0, 0.62, facing), 3.0) * 0.42' : 'pow(1.0 - facing, 2.6) * 0.75'};
          gl_FragColor = vec4(color * a * strength * (0.12 + day), 1.0);
          #include <colorspace_fragment>
        }`,
    })
  g.add(new Mesh(new SphereGeometry(id === 'earth' ? 1.031 : 1.012, 128, 64), make(false)), new Mesh(new SphereGeometry(1.2, 96, 64), make(true)))
  g.children.forEach((m) => (m.renderOrder = 2))
  return g
}

/** Deep space with colorful gas and pin-sharp stars. */
export function deepSpace(look: Look): Group {
  const g = new Group()
  const colors = { a: ['#1d1660', '#5140c8', '#1f86d8'], b: ['#170e4a', '#6f35b8', '#1c74bd'], c: ['#0d0e30', '#4a3fa8', '#1f6fb0'] }[look.id]!
  const gas = new Mesh(
    new SphereGeometry(300, 48, 32),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { base: { value: new Color(colors[0]) }, one: { value: new Color(colors[1]) }, two: { value: new Color(colors[2]) } },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 base, one, two; varying vec3 vDir; ${NOISE}
        void main() {
          vec3 d = normalize(vDir);
          vec3 q = d * 2.6 + (fbm(d * 3.0) - 0.5) * 1.6;
          vec3 c = base + one * pow(smoothstep(0.34, 0.8, fbm(q)), 1.4) * 0.9 + two * pow(smoothstep(0.36, 0.8, fbm(q + 7.0)), 1.5) * 0.8;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }),
  )
  gas.renderOrder = -2
  const count = 2600
  const [at, size, tint] = [new Float32Array(count * 3), new Float32Array(count), new Float32Array(count * 3)]
  const v = new Vector3()
  const c = new Color()
  for (let i = 0; i < count; i++) {
    v.randomDirection().multiplyScalar(250).toArray(at, i * 3)
    size[i] = 1.5 + Math.random() ** 9 * 7
    c.set(['#ffffff', '#ffe3b8', '#bcd6ff'][i % 3]).toArray(tint, i * 3)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new BufferAttribute(at, 3))
  shape.setAttribute('size', new BufferAttribute(size, 1))
  shape.setAttribute('tint', new BufferAttribute(tint, 3))
  const stars = new Points(
    shape,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: 'attribute float size; attribute vec3 tint; varying vec3 vC; void main() { vC = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * 2.6; }',
      fragmentShader: 'varying vec3 vC; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * (pow(max(0.0, 1.0 - r), 2.5) * 1.6), 1.0); }',
    }),
  )
  stars.renderOrder = -1
  g.add(gas, stars)
  return g
}
