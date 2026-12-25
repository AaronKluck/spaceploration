import { Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Plane, RingGeometry, Vector3, type Raycaster, type Scene } from 'three'
import type { World } from '../content/place'
import { SIZE, spotAt, type Board, type Mirrors, type Spot, type Turn } from './mirrorBoard'
import { IceModel, mirrorModel, rockModel, tiles, type MirrorLook } from './mirrorModels'
import { placeOf } from './mirrorPlaces'

const FLOOR = new Plane(new Vector3(0, 1, 0), 0)
const ANGLES: Record<Turn, number> = { '\\': -Math.PI / 4, '/': Math.PI / 4 }

/** Shows the crater floor: rocks, ice and mirrors. It knows nothing about the rules. */
export class MirrorStage {
  private readonly all = new Group()
  /** Things that shrink away, such as a mirror he took back. */
  private readonly leaving = new Group()
  private readonly mirrors = new Map<Spot, Group>()
  /** Mirrors that he can't move. */
  private readonly fixed = new Map<Spot, Group>()
  private readonly ice = new Map<Spot, { model: IceModel; glow: number }>()
  private readonly ring = new Mesh(new RingGeometry(0.34, 0.45, 48).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ffd23e', transparent: true, depthWrite: false }))
  private clock = 0
  private hint?: Spot
  /** True while something moves that throws a shadow. */
  moving = true

  constructor(
    scene: Scene,
    private readonly world: World,
  ) {
    scene.add(this.all, this.leaving, this.ring)
  }

  /** Starts over with a new board. */
  lay(board: Board, hint?: Spot): void {
    for (const body of [...this.all.children]) this.leaving.add(body)
    this.mirrors.clear()
    this.fixed.clear()
    this.ice.clear()
    this.hint = hint
    this.arrive(new Group().add(tiles(board)))
    for (const spot of board.rocks) this.arrive(rockModel(spot, this.world.ground), spot)
    this.fix(board.stuck, 'stuck')
    this.fix(board.halves, 'half')
    for (const spot of board.ice) {
      const model = new IceModel(spot)
      this.ice.set(spot, { model, glow: 0 })
      this.arrive(model.body, spot)
    }
  }

  private fix(mirrors: Mirrors, look: MirrorLook): void {
    for (const [spot, turn] of mirrors) {
      const body = this.arrive(mirrorModel(look), spot)
      body.rotation.y = ANGLES[turn]
      this.fixed.set(spot, body)
    }
  }

  private arrive(body: Group, spot?: Spot): Group {
    if (spot !== undefined) body.position.copy(placeOf(spot))
    body.userData.grown = 0
    this.all.add(body)
    return body
  }

  /** Puts down, turns and takes away mirrors until they stand like this. */
  show(mirrors: Mirrors): void {
    for (const [spot, body] of this.mirrors) {
      if (mirrors.has(spot)) continue
      this.leaving.add(body)
      this.mirrors.delete(spot)
    }
    for (const [spot, turn] of mirrors) {
      if (!this.mirrors.has(spot)) this.mirrors.set(spot, this.arrive(mirrorModel(), spot))
      const { userData } = this.mirrors.get(spot)!
      userData.turn = ANGLES[turn]
      userData.angle ??= ANGLES[turn] - 1.2
    }
  }

  /** Every mirror whirls around, and stops the way it was. */
  whirl(): void {
    for (const { userData } of this.mirrors.values()) userData.angle -= Math.PI * 6
  }

  wiggle(spot: Spot): void {
    const body = this.ice.get(spot)?.model.body ?? this.fixed.get(spot)
    if (body) body.userData.wiggle = 0.35
  }

  /** The square a tap landed on. A mirror stands up, so it counts before the floor behind it. */
  tapped(ray: Raycaster): Spot | undefined {
    for (const [spot, body] of [...this.mirrors, ...this.fixed]) if (ray.intersectObject(body, true).length) return spot
    const at = ray.ray.intersectPlane(FLOOR, new Vector3())
    if (!at) return undefined
    const [col, row] = [Math.floor(at.x + SIZE / 2), Math.floor(at.z + SIZE / 2)]
    return col < 0 || row < 0 || col >= SIZE || row >= SIZE ? undefined : spotAt(col, row)
  }

  /** `glow` says how brightly each piece of ice shines, from 0 to 1. */
  update(dt: number, glow: (spot: Spot) => number): void {
    this.clock += dt
    this.moving = this.leaving.children.length > 0
    for (const body of this.all.children) this.settle(body as Group, dt)
    for (const body of this.mirrors.values()) this.turnMirror(body, dt)
    for (const body of [...this.leaving.children]) this.shrink(body as Group, dt)
    for (const [spot, ice] of this.ice) {
      const want = glow(spot)
      ice.glow = MathUtils.damp(ice.glow, want, want > ice.glow ? 12 : 4, dt)
      ice.model.glow(ice.glow, this.clock)
    }
    this.pulseRing()
  }

  /** Grows a new piece, a bit too big at first, and shakes one that was tapped. */
  private settle({ userData, scale, rotation }: Group, dt: number): void {
    const { grown, wiggle = 0 } = userData as { grown: number; wiggle?: number }
    if (grown >= 1 && !wiggle) return
    this.moving = true
    const size = Math.min(1, grown + dt * 4)
    userData.grown = size
    userData.wiggle = Math.max(0, wiggle - dt)
    scale.setScalar(size + Math.sin(size * Math.PI) * 0.18)
    rotation.z = Math.sin(wiggle * 50) * wiggle * 0.4
  }

  private turnMirror({ userData, rotation }: Group, dt: number): void {
    if (Math.abs(userData.angle - userData.turn) < 0.002) return
    this.moving = true
    rotation.y = userData.angle = MathUtils.damp(userData.angle, userData.turn, 9, dt)
  }

  private shrink(body: Group, dt: number): void {
    body.scale.setScalar(Math.max(0.001, body.scale.x - dt * 6))
    if (body.scale.x > 0.001) return
    body.removeFromParent()
    body.traverse((o) => 'isInstancedMesh' in o && (o as InstancedMesh).dispose())
  }

  /** Marks the square that needs a mirror, until one stands there. */
  private pulseRing(): void {
    this.ring.visible = this.hint !== undefined && !this.mirrors.has(this.hint)
    if (!this.ring.visible) return
    const pulse = Math.sin(this.clock * 5)
    this.ring.position.copy(placeOf(this.hint!, 0.05))
    this.ring.scale.setScalar(1 + pulse * 0.12)
    this.ring.material.opacity = 0.7 + pulse * 0.3
  }
}
