import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LatheGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import { SUN } from './paint'
import { clock, NOISE } from './shading'

const tint = new Color()

interface Puff {
  p: Vector3
  v: Vector3
  age: number
  life: number
  size: number
}

/** Puffs of smoke, dust or sparkle: soft, lit from the Sun's side, and always facing us. */
export class Puffs {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>
  private readonly list: Puff[]
  private readonly place: InstancedBufferAttribute
  private readonly look: InstancedBufferAttribute
  private next = 0

  constructor(count = 120) {
    const shape = new InstancedBufferGeometry()
    const square = new PlaneGeometry(1, 1)
    shape.index = square.index
    shape.attributes.position = square.attributes.position
    this.place = new InstancedBufferAttribute(new Float32Array(count * 4), 4)
    this.look = new InstancedBufferAttribute(new Float32Array(count * 4), 4)
    shape.setAttribute('place', this.place)
    shape.setAttribute('look', this.look)
    shape.instanceCount = count
    this.mesh = new Mesh(shape, puffMaterial())
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = 5
    this.mesh.raycast = () => undefined
    this.list = Array.from({ length: count }, () => ({ p: new Vector3(), v: new Vector3(), age: 1, life: 1, size: 0 }))
    this.update(0)
  }

  add(at: Vector3, velocity: Vector3, size: number, life: number, color = '#ffffff'): void {
    const puff = this.list[this.next]
    puff.p.copy(at)
    puff.v.copy(velocity)
    puff.age = 0
    puff.life = life
    puff.size = size
    tint.set(color).toArray(this.look.array, this.next * 4)
    this.next = (this.next + 1) % this.list.length
  }

  burst(at: Vector3, count: number, speed: number, size: number, colors: string[], life = 1.2): void {
    const v = new Vector3()
    for (let i = 0; i < count; i++) {
      v.randomDirection().multiplyScalar(speed * (0.35 + Math.random() * 0.65))
      this.add(at, v, size * (0.5 + Math.random()), life * (0.6 + Math.random() * 0.6), colors[i % colors.length])
    }
  }

  update(dt: number): void {
    this.list.forEach((puff, i) => {
      puff.age += dt
      const t = Math.min(1, puff.age / puff.life)
      puff.v.multiplyScalar(Math.exp(-1.6 * dt))
      puff.p.addScaledVector(puff.v, dt)
      // Smoke spreads as it fades.
      const size = t >= 1 ? 0 : puff.size * Math.min(1, t * 8) * (1.25 + t * 1.1)
      this.place.setXYZW(i, puff.p.x, puff.p.y, puff.p.z, size)
      this.look.setW(i, t)
    })
    this.place.needsUpdate = this.look.needsUpdate = true
  }
}

function puffMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { sun: { value: SUN.clone().normalize() } },
    vertexShader: `
      attribute vec4 place, look; varying vec2 vAt; varying vec4 vLook; varying float vSeed; varying vec3 vSun; uniform vec3 sun;
      void main() {
        vAt = position.xy * 2.0; vLook = look; vSeed = float(gl_InstanceID) * 7.31;
        vSun = normalize((viewMatrix * vec4(sun, 0.0)).xyz);
        vec4 p = modelViewMatrix * vec4(place.xyz, 1.0);
        p.xy += position.xy * place.w;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 vAt; varying vec4 vLook; varying float vSeed; varying vec3 vSun;
      ${NOISE}
      void main() {
        float r = length(vAt);
        float n = noise(vec3(vAt * 2.2, vSeed + vLook.a)) * 0.65 + noise(vec3(vAt * 5.0, vSeed)) * 0.35;
        float thick = smoothstep(1.0, 0.3, r + (n - 0.35) * 0.55);
        vec3 normal = vec3(vAt, sqrt(max(0.0, 1.0 - r * r)));
        float lit = 0.55 + 0.5 * dot(normalize(normal + (n - 0.5) * 0.9), vSun);
        gl_FragColor = vec4(vLook.rgb * lit * 1.15, thick * pow(1.0 - vLook.a, 1.3) * 0.92);
        if (gl_FragColor.a < 0.01) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** Loose pieces that tumble and bounce. */
export class Debris {
  private pieces: { o: Object3D; v: Vector3; spin: Vector3 }[] = []

  constructor(
    private readonly gravity: number,
    private readonly ground: number | null,
  ) {}

  add(o: Object3D, velocity: Vector3, spin = 3): void {
    this.pieces.push({ o, v: velocity.clone(), spin: new Vector3().randomDirection().multiplyScalar(spin) })
  }

  update(dt: number): void {
    for (const { o, v, spin } of this.pieces) {
      v.y -= this.gravity * dt
      o.position.addScaledVector(v, dt)
      o.rotation.x += spin.x * dt
      o.rotation.y += spin.y * dt
      o.rotation.z += spin.z * dt
      if (this.ground !== null && o.position.y < this.ground && v.y < 0) {
        o.position.y = this.ground
        v.set(v.x * 0.6, -v.y * 0.45, v.z * 0.6)
        spin.multiplyScalar(0.6)
      }
    }
  }

  clear(): void {
    for (const { o } of this.pieces) o.removeFromParent()
    this.pieces = []
  }
}

/** Fire from an engine, the thin blue glow of an ion engine, or the long bright beam of a fusion engine, pointing down from y = 0. */
export class Flame {
  readonly group = new Group()

  constructor(
    size = 1,
    readonly kind: 'fire' | 'ion' | 'fusion' = 'fire',
  ) {
    if (kind === 'fire') {
      // A wide orange plume with a small white-hot one inside.
      this.group.add(plume(0.3, 1.5, '#ff5a0a', '#ffb52e', 1.1), plume(0.17, 0.85, '#ffc24a', '#fff6e0', 1.7))
    } else if (kind === 'fusion') {
      this.group.add(plume(0.2, 3.4, '#a01aff', '#ff6ad5', 1), plume(0.09, 2.7, '#ff7ae0', '#fff2ff', 1.3))
    } else {
      this.group.add(plume(0.2, 1.7, '#0a35ff', '#1f6bff', 1), plume(0.1, 1.2, '#1a5cff', '#6fb4ff', 1))
    }
    this.group.scale.setScalar(size)
    this.power(0)
  }

  /** 0 is off, 1 is full. Call every frame while burning. */
  power(level: number): void {
    this.group.visible = level > 0.02
    // Fire flickers. The others are perfectly steady.
    for (const cone of this.group.children) cone.scale.set(1, level * (this.kind !== 'fire' ? 1 : 0.85 + Math.random() * 0.3), 1)
  }
}

function plume(wide: number, long: number, edge: string, core: string, bright: number): Mesh {
  const outline = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24
    return new Vector2(Math.max(0.001, wide * (0.55 + 0.9 * t) * (1 - t ** 3)), -t * long)
  })
  const mesh = new Mesh(
    new LatheGeometry(outline, 32),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { time: clock, reach: { value: long }, bright: { value: bright }, edge: { value: new Color(edge) }, core: { value: new Color(core) } },
      vertexShader: `varying vec3 vNormal2, vEye, vAt;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vAt = position; vNormal2 = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform float time, reach, bright; uniform vec3 edge, core; varying vec3 vNormal2, vEye, vAt;
        ${NOISE}
        void main() {
          float t = -vAt.y / reach;
          float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
          float n = noise(vec3(vAt.xz * 9.0, vAt.y * 5.0 + time * 14.0));
          float a = pow(facing, 1.6) * smoothstep(1.0, 0.35, t + (n - 0.5) * 0.6);
          gl_FragColor = vec4(mix(edge, core, facing * (1.0 - t)) * a * bright, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  )
  mesh.renderOrder = 4
  return mesh
}
