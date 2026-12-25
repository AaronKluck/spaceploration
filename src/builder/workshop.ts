import { Group, MathUtils, MeshBasicMaterial, Object3D, Plane, Scene, Vector3, type Mesh, type Raycaster } from 'three'
import { play } from '../core/sound'
import { save, store } from '../save/save'
import type { Step } from './advice'
import type { Puffs } from '../world/effects'
import { partModel, rocketModel, type PlacedPart, type RocketModel } from './rocketModel'
import type { Design, PartKind } from './rules'
import { HEIGHTS, openSlot, placePart, removePart, restingPlace, sameSlot, slotNear, type Slot } from './snapping'
import { leftOf, type Tray } from './tray'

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
  private clock = 0
  /** What "Help me" is pointing at. */
  private suggested: { step: Step; ghost: Object3D | null } | null = null

  constructor(
    private readonly scene: Scene,
    private readonly puffs: Puffs,
    private readonly tray: Tray,
    private readonly listener: Listener,
  ) {
    scene.add(this.rocket)
  }

  get busy(): boolean {
    return !!this.held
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
    const slot = this.slotFor(kind)
    if (!slot) return this.listener.refused(kind)
    this.snapOn(kind, slot)
  }

  /** Shows where a piece should go, or which one should come off. */
  suggest(step: Step): void {
    this.forgetSuggestion()
    const ghost = step.do === 'add' ? this.addGhost(step.kind, step.slot) : null
    this.suggested = { step, ghost }
  }

  /** Where a new piece goes, or null if there is none left or no room for it. */
  private slotFor(kind: PartKind): Slot | null {
    if (!leftOf(this.tray, save.design, kind)) return null
    const step = this.suggested?.step
    return step?.do === 'add' && step.kind === kind ? step.slot : openSlot(save.design, kind)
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
    this.clock += dt
    if (this.suggested) this.pointOut(this.suggested)
  }

  /** The ghost blinks, and a piece that should come off wiggles. */
  private pointOut({ step, ghost }: { step: Step; ghost: Object3D | null }): void {
    if (ghost) ghost.visible = !this.held?.slot && Math.sin(this.clock * 7) > -0.5
    if (step.do === 'add') return
    const part = this.model.parts.find((p) => sameSlot(p.slot, step.slot))
    if (part) part.group.position.x += Math.sin(this.clock * 22) * 0.05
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
  take(kind: PartKind): void {
    if (this.busy) return
    if (leftOf(this.tray, save.design, kind)) this.hold(kind)
    else this.listener.refused(kind)
  }

  private hold(kind: PartKind): void {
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
    if (!this.slotFor(kind)) return this.listener.refused(kind)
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
    held.ghost = slot && this.addGhost(held.kind, slot)
  }

  private addGhost(kind: PartKind, slot: Slot): Object3D {
    const ghost = ghostOf(kind)
    const { x, y } = restingPlace(save.design, slot)
    ghost.position.set(x, y, 0)
    this.rocket.add(ghost)
    return ghost
  }

  /** Parts above the ghost move up to make room for it. */
  private gapUnder(part: PlacedPart): number {
    const coming = this.held?.slot ? this.held : this.suggested?.ghost ? this.suggested.step : null
    const slot = coming?.slot
    const above = slot?.at === 'stack' && part.slot.at === 'stack' && part.slot.index >= slot.index
    return above ? HEIGHTS[coming!.kind] : 0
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

  private forgetSuggestion(): void {
    this.suggested?.ghost?.removeFromParent()
    this.suggested = null
  }

  private build(design: Design): void {
    this.forgetSuggestion()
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
