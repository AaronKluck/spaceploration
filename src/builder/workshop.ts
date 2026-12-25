import { Group, MathUtils, MeshBasicMaterial, Object3D, Plane, Scene, Vector3, type Mesh, type Raycaster } from 'three'
import { play } from '../core/sound'
import { save, store } from '../save/save'
import type { Puffs } from '../world/effects'
import { partModel, rocketModel, type PlacedPart, type RocketModel } from './rocketModel'
import type { Design, PartKind } from './rules'
import { HEIGHTS, openSlot, placePart, removePart, restingPlace, sameSlot, slotNear, type Slot } from './snapping'

const EMPTY: Design = { stack: [], left: false, right: false, fins: false }
/** The rocket stands on the first. A held piece moves along the second, a little nearer to us. */
const ROCKET_PLANE = new Plane(new Vector3(0, 0, 1), 0)
const HAND_PLANE = new Plane(new Vector3(0, 0, 1), -0.9)
const DROP_IN_FROM = new Vector3(0, 3, 0)
const GHOST = new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false })

interface Held {
  kind: PartKind
  group: Group
  /** Where it would snap on if he let go now. */
  slot: Slot | null
  ghost: Object3D | null
}

interface Listener {
  /** The rocket is different now, and nothing is in his hand. */
  changed(design: Design): void
  added(kind: PartKind): void
  refused(kind: PartKind): void
  holding(on: boolean): void
}

/** Puts the rocket together: snapping pieces on, moving them around and taking them off. */
export class Workshop {
  readonly rocket = new Group()
  model!: RocketModel

  /** How far each part still is from where it belongs. */
  private offsets = new Map<PlacedPart, Vector3>()
  private held: Held | null = null
  private turning = false
  private spin = 0
  /** Pieces waiting to be snapped on by "Help me". */
  private queue: PartKind[] = []
  private queueClock = 0

  constructor(
    private readonly scene: Scene,
    private readonly puffs: Puffs,
    private readonly listener: Listener,
  ) {
    scene.add(this.rocket)
  }

  get busy(): boolean {
    return !!this.held || this.queue.length > 0
  }

  /** How much space to leave for the rocket on screen, with room for the piece in his hand. */
  get height(): number {
    return this.model.height + (this.held ? HEIGHTS[this.held.kind] : 0)
  }

  show(design: Design): void {
    this.build(design)
    this.listener.changed(design)
  }

  add(kind: PartKind): void {
    const slot = openSlot(save.design, kind)
    if (!slot) return this.listener.refused(kind)
    this.snapOn(kind, slot)
  }

  /** Builds a rocket that works, one piece at a time. */
  follow(d: Design): void {
    this.show(EMPTY)
    this.queue = [...d.stack, ...(d.fins ? (['fins'] as const) : []), ...(d.left ? (['booster', 'booster'] as const) : [])]
  }

  faceFront(): void {
    this.spin = 0
  }

  update(dt: number): void {
    for (const part of this.model.parts) {
      const offset = this.offsets.get(part)!
      offset.x = MathUtils.damp(offset.x, 0, 14, dt)
      offset.y = MathUtils.damp(offset.y, this.gapUnder(part), 14, dt)
      offset.z = MathUtils.damp(offset.z, 0, 14, dt)
      part.group.position.set(part.x, part.y, 0).add(offset)
    }
    this.spin = MathUtils.damp(this.spin, 0, this.held ? 8 : 0.5, dt)
    this.rocket.rotation.y = this.spin
    this.queueClock += dt
    if (!this.queue.length || this.queueClock < 0.4) return
    this.queueClock = 0
    this.add(this.queue.shift()!)
  }

  // ---------- Pressing and dragging ----------

  /** Takes off the piece he tapped. */
  tap(ray: Raycaster): void {
    const part = this.partAt(ray)
    if (!part || this.busy) return
    this.takeOff(part.slot)
    play('pop')
    this.listener.changed(save.design)
  }

  /** Lifts a piece off the rocket. A drag that starts anywhere else turns the rocket. */
  grab(ray: Raycaster): void {
    if (this.busy) return
    const part = this.partAt(ray)
    if (!part) {
      this.turning = true
      return
    }
    this.hold(part.kind)
    this.takeOff(part.slot)
  }

  /** Picks up a new piece. */
  hold(kind: PartKind): void {
    if (this.busy) return
    this.held = { kind, group: partModel(kind), slot: null, ghost: null }
    this.scene.add(this.held.group)
    this.listener.holding(true)
    play('tap')
  }

  drag(dx: number, ray: Raycaster): void {
    if (this.turning) this.spin += dx * 0.01
    if (!this.held) return
    const { kind, group } = this.held
    ray.ray.intersectPlane(HAND_PLANE, group.position)
    group.position.y -= HEIGHTS[kind] / 2
    const at = ray.ray.intersectPlane(ROCKET_PLANE, new Vector3())
    if (at) this.aim(slotNear(save.design, kind, at.x - this.rocket.position.x, at.y - this.rocket.position.y))
  }

  drop(): void {
    this.turning = false
    if (!this.held) return
    const { kind, group, slot, ghost } = this.held
    this.held = null
    group.removeFromParent()
    ghost?.removeFromParent()
    this.listener.holding(false)
    if (slot) return this.snapOn(kind, slot, this.rocket.worldToLocal(group.position))
    if (!openSlot(save.design, kind)) return this.listener.refused(kind)
    play('pop')
    this.puffs.burst(group.position.setY(group.position.y + HEIGHTS[kind] / 2), 9, 1.8, 0.3, ['#ffffff'], 0.6)
    this.listener.changed(save.design)
  }

  private partAt(ray: Raycaster): PlacedPart | undefined {
    // The rocket may have changed since it was last drawn.
    this.rocket.updateMatrixWorld()
    let node: Object3D | null = ray.intersectObject(this.model.group, true)[0]?.object ?? null
    while (node && !this.model.parts.some((p) => p.group === node)) node = node.parent
    return this.model.parts.find((p) => p.group === node)
  }

  /** Shows where the held piece would go. */
  private aim(slot: Slot | null): void {
    const held = this.held!
    if (slot === held.slot || (slot && held.slot && sameSlot(slot, held.slot))) return
    held.slot = slot
    held.ghost?.removeFromParent()
    held.ghost = slot && ghostOf(held.kind)
    if (!slot || !held.ghost) return
    const { x, y } = restingPlace(save.design, slot)
    held.ghost.position.set(x, y, 0)
    this.rocket.add(held.ghost)
  }

  /** Parts above the ghost move up to make room for it. */
  private gapUnder(part: PlacedPart): number {
    const slot = this.held?.slot
    const above = slot?.at === 'stack' && part.slot.at === 'stack' && part.slot.index >= slot.index
    return above ? HEIGHTS[this.held!.kind] : 0
  }

  // ---------- Changing the rocket ----------

  private snapOn(kind: PartKind, slot: Slot, from?: Vector3): void {
    const { x, y } = restingPlace(save.design, slot)
    const start = from ?? DROP_IN_FROM.clone().add(new Vector3(x, y, 0))
    this.change(placePart(save.design, kind, slot), (now) => (sameSlot(now, slot) ? start : shifted(now, slot, -1)))
    play('snap')
    this.listener.added(kind)
    this.listener.changed(save.design)
  }

  private takeOff(slot: Slot): void {
    this.change(removePart(save.design, slot), (now) => shifted(now, slot, 1))
  }

  /** Swaps in a changed rocket. `before` gives each part's old slot or starting spot, so it can slide from there. */
  private change(design: Design, before: (now: Slot) => Slot | Vector3): void {
    const old = this.model.parts
    this.build(design)
    for (const part of this.model.parts) {
      const was = before(part.slot)
      const start = was instanceof Vector3 ? was : old.find((p) => sameSlot(p.slot, was))?.group.position
      if (start) this.offsets.get(part)!.copy(start).sub(new Vector3(part.x, part.y, 0))
    }
  }

  private build(design: Design): void {
    save.design = design
    store()
    this.model?.group.removeFromParent()
    this.model = rocketModel(design)
    this.rocket.add(this.model.group)
    this.offsets = new Map(this.model.parts.map((p) => [p, new Vector3()]))
  }
}

/** The slot `by` places along, for parts at or above the changed slot. */
function shifted(slot: Slot, changed: Slot, by: 1 | -1): Slot {
  if (slot.at !== 'stack' || changed.at !== 'stack' || slot.index < changed.index) return slot
  return { at: 'stack', index: slot.index + by }
}

function ghostOf(kind: PartKind): Object3D {
  const ghost = partModel(kind)
  ghost.traverse((o) => {
    if (!('isMesh' in o)) return
    ;(o as Mesh).material = GHOST
    o.castShadow = false
  })
  return ghost
}
