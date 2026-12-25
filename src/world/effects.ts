import {
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from 'three'

const helper = new Object3D()
const tint = new Color()

/** Puffs of smoke, dust or sparkle. */
export class Puffs {
  readonly mesh: InstancedMesh
  private readonly list: { p: Vector3; v: Vector3; age: number; life: number; size: number }[]
  private next = 0

  constructor(count = 120) {
    this.mesh = new InstancedMesh(new SphereGeometry(0.5, 14, 10), new MeshStandardMaterial({ roughness: 0.7 }), count)
    this.mesh.frustumCulled = false
    this.list = Array.from({ length: count }, () => ({ p: new Vector3(), v: new Vector3(), age: 1, life: 1, size: 0 }))
    for (let i = 0; i < count; i++) this.mesh.setColorAt(i, tint.set('#ffffff'))
    this.update(0)
  }

  add(at: Vector3, velocity: Vector3, size: number, life: number, color = '#ffffff'): void {
    const puff = this.list[this.next]
    puff.p.copy(at)
    puff.v.copy(velocity)
    puff.age = 0
    puff.life = life
    puff.size = size
    this.mesh.setColorAt(this.next, tint.set(color))
    this.mesh.instanceColor!.needsUpdate = true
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
      const t = puff.age / puff.life
      puff.v.multiplyScalar(Math.exp(-1.6 * dt))
      puff.p.addScaledVector(puff.v, dt)
      helper.position.copy(puff.p)
      helper.scale.setScalar(t >= 1 ? 0 : puff.size * Math.min(1, t * 8) * (1 - t * t))
      helper.updateMatrix()
      this.mesh.setMatrixAt(i, helper.matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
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

/** A flickering toy flame pointing down from y = 0. */
export class Flame {
  readonly group = new Group()

  constructor(size = 1) {
    ;['#ff7a1a', '#ffc21f', '#fff6d8'].forEach((color, i) => {
      const cone = new Mesh(
        new ConeGeometry(0.27, 1.1, 20).rotateX(Math.PI).translate(0, -0.52, 0),
        // Each layer is painted over the last, so the bright middle shows through.
        new MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthWrite: false }),
      )
      cone.renderOrder = i + 1
      cone.userData.size = 1 - i * 0.28
      this.group.add(cone)
    })
    this.group.scale.setScalar(size)
    this.power(0)
  }

  /** 0 is off, 1 is full. Call every frame while burning. */
  power(level: number): void {
    this.group.visible = level > 0.02
    for (const cone of this.group.children) {
      const s = cone.userData.size as number
      cone.scale.set(s, s * level * (0.75 + Math.random() * 0.55), s)
    }
  }
}
