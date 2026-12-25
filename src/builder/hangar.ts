import { Color, Group, MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { HANGAR_LINES, OUTCOME_LINES, PART_INFO, SHORT_LINES } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { later, newScene, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { save, store } from '../save/save'
import { Puffs } from '../world/effects'
import { light, stars } from '../world/toy'
import { HangarUi } from './hangarUi'
import { Launch } from './launch'
import { launchSite, PAD_HEIGHT } from './launchSite'
import { rocketModel, type PlacedPart, type RocketModel } from './rocketModel'
import {
  addPart,
  fly,
  recipe,
  removePart,
  STARTING_PARTS,
  type Design,
  type OutcomeKind,
  type PartKind,
  type Slot,
} from './rules'

const DAY = new Color('#8fd3ff')
const NIGHT = new Color('#1b1147')
const EMPTY: Design = { stack: [], left: false, right: false, fins: false }
const COUNT_FROM = 3
const COUNT_SECONDS = 0.75
/** Each part is only introduced once per visit to the game. */
const introduced = new Set<PartKind>()

/** Build a rocket out of pieces, then launch it. */
export function hangar(target: PlaceId): Screen {
  const { need } = places[target]
  const unlocked: PartKind[] = [...STARTING_PARTS, ...save.earned]
  const scene = newScene('#8fd3ff')
  const camera = new PerspectiveCamera(34, 1, 0.1, 400)
  const sun = light(scene, 9)
  const sunOffset = sun.position.clone()
  const sky = stars(150)
  const puffs = new Puffs(160)
  const rocket = new Group()
  scene.add(sky.mesh, launchSite(), puffs.mesh, rocket)

  const ui = new HangarUi(target, unlocked, { add, help, launch, skip: () => flight?.outcome === 'ok' && leave() })
  let model: RocketModel
  /** How far each part still has to fall into place. */
  let falling = new Map<PlacedPart, number>()
  /** Pieces waiting to be snapped on by "Help me". */
  let queue: PartKind[] = []
  let queueClock = 0
  let spin = 0
  let fails = 0
  let countdown = -1
  let flight: { show: Launch; outcome: OutcomeKind; told: boolean } | null = null
  let leaving = false

  const building = () => countdown < 0 && !flight
  const wantsHint = () => fails > 0 || !save.visited.length

  // ---------- Building ----------

  function add(kind: PartKind): void {
    if (!building()) return
    const next = addPart(save.design, kind)
    if (!next) {
      play('thunk')
      return ui.refuse(kind)
    }
    change(next, newSlot(save.design, next, kind), 1)
    play('snap')
    if (introduced.has(kind)) return
    introduced.add(kind)
    say(PART_INFO[kind].about)
  }

  function remove(slot: Slot): void {
    change(removePart(save.design, slot), slot, -1)
    play('pop')
  }

  /** Swaps in a changed rocket, letting the parts above the change slide into place. */
  function change(next: Design, slot: Slot, by: 1 | -1): void {
    const before = new Map(model.parts.map((p) => [slotKey(p.slot), p.y + (falling.get(p) ?? 0)]))
    show(next)
    falling = new Map(
      model.parts.map((p) => {
        const isNew = by === 1 && slotKey(p.slot) === slotKey(slot)
        const from = isNew ? p.y + 3 : before.get(slotKey(slotBefore(p.slot, slot, by)))
        return [p, (from ?? p.y) - p.y]
      }),
    )
  }

  function show(design: Design): void {
    save.design = design
    store()
    model?.group.removeFromParent()
    model = rocketModel(design)
    rocket.add(model.group)
    falling = new Map()
    ui.refresh(design, wantsHint())
  }

  function help(): void {
    if (!building()) return
    const d = recipe(unlocked, need)
    show(EMPTY)
    queue = [...d.stack, 'fins', ...(d.left ? (['booster', 'booster'] as const) : [])]
  }

  function buildStep(dt: number): void {
    for (const [part, offset] of falling) {
      falling.set(part, MathUtils.damp(offset, 0, 14, dt))
      part.group.position.y = part.y + falling.get(part)!
    }
    spin = MathUtils.damp(spin, 0, 0.5, dt)
    rocket.rotation.y = spin
    queueClock += dt
    if (!queue.length || queueClock < 0.4) return
    queueClock = 0
    add(queue.shift()!)
  }

  // ---------- Launching ----------

  function launch(): void {
    if (!building() || queue.length) return
    const { kind } = fly(save.design, need)
    if (kind === 'empty' || kind === 'noCabin') {
      play('thunk')
      say(OUTCOME_LINES[kind])
      return ui.showHint(save.design, true)
    }
    quiet()
    spin = rocket.rotation.y = 0
    countdown = 0
    ui.setFlying(true)
  }

  function countStep(dt: number): void {
    const shown = countdown === 0 ? -1 : Math.floor(countdown / COUNT_SECONDS)
    countdown += dt
    const now = Math.floor(countdown / COUNT_SECONDS)
    if (now === shown) return
    if (now < COUNT_FROM) {
      ui.count(String(COUNT_FROM - now))
      return play('beep')
    }
    ui.count('')
    play('go')
    countdown = -1
    const outcome = fly(save.design, need).kind
    ui.setFlying(true, outcome === 'ok')
    flight = { show: new Launch(scene, rocket, model, save.design, outcome, puffs), outcome, told: false }
  }

  function flightStep(dt: number): void {
    if (!flight) return
    const { show: launchShow, outcome } = flight
    launchShow.update(dt)
    if (launchShow.failed && !flight.told) {
      flight.told = true
      fails++
      explain(outcome)
    }
    if (launchShow.away) leave()
    if (launchShow.over) backToPad()
  }

  function explain(outcome: OutcomeKind): void {
    if (outcome === 'ok') return
    say(outcome === 'short' ? SHORT_LINES[target] : OUTCOME_LINES[outcome])
    if (outcome === 'noEngine' || outcome === 'noFuel' || outcome === 'noOxygen' || outcome === 'tooHeavy') play('whoops')
  }

  function backToPad(): void {
    flight?.show.clear()
    flight = null
    rocket.position.set(0, PAD_HEIGHT, 0)
    rocket.rotation.set(0, 0, 0)
    ui.setFlying(false)
    show(save.design)
  }

  function leave(): void {
    if (leaving) return
    leaving = true
    go({ name: 'map', travelTo: target })
  }

  // ---------- Camera and sky ----------

  const look = new Vector3(0, 1.6, 0)
  const wantLook = new Vector3()
  let distance = 11

  function moveCamera(dt: number): void {
    const tall = Math.max(2.6, model.height)
    const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const roomy = Math.max((tall + 2.9) / (2 * half), 4.6 / (2 * half * camera.aspect))
    if (flight) flight.show.focus(wantLook)
    else wantLook.set(0, PAD_HEIGHT + tall / 2, 0)
    look.lerp(wantLook, 1 - Math.exp(-(flight ? 9 : 4) * dt))
    distance = MathUtils.damp(distance, roomy + (flight ? 4 : 0), 3, dt)
    camera.position.set(look.x, look.y + distance * 0.1, look.z + distance)
    const shake = (flight?.show.shake ?? 0) * 0.3
    camera.position.x += (Math.random() - 0.5) * shake
    camera.position.y += (Math.random() - 0.5) * shake
    camera.lookAt(look)
    // While building, keep the rocket clear of the buttons.
    camera.setViewOffset(innerWidth, innerHeight, 0, flight ? 0 : innerHeight * 0.07, innerWidth, innerHeight)
    sun.target.position.copy(look)
    sun.position.copy(look).add(sunOffset)
  }

  function paintSky(): void {
    const height = MathUtils.smoothstep(camera.position.y, 14, 62)
    ;(scene.background as Color).copy(DAY).lerp(NIGHT, height)
    sky.material.opacity = height
    sky.mesh.position.copy(camera.position)
  }

  backToPad()
  later(500, () => building() && say(HANGAR_LINES[target]))

  return {
    scene,
    camera,
    ui: ui.root,
    tap(ray) {
      if (!building() || queue.length) return
      let node: Object3D | null = ray.intersectObject(model.group, true)[0]?.object ?? null
      while (node && !node.userData.slot) node = node.parent
      if (node) remove(node.userData.slot as Slot)
    },
    drag(dx) {
      if (building()) spin += dx * 0.01
    },
    update(dt) {
      if (countdown >= 0) countStep(dt)
      else if (flight) flightStep(dt)
      else buildStep(dt)
      puffs.update(dt)
      moveCamera(dt)
      paintSky()
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}

const slotKey = (slot: Slot): string => (slot.at === 'stack' ? `stack-${slot.index}` : slot.at)

/** Where the part now in `slot` was before the change. */
function slotBefore(slot: Slot, changed: Slot, by: 1 | -1): Slot {
  if (slot.at !== 'stack' || changed.at !== 'stack' || slot.index < changed.index) return slot
  return { at: 'stack', index: slot.index - by }
}

/** Where a part that was just added ended up. */
function newSlot(before: Design, after: Design, kind: PartKind): Slot {
  if (kind === 'fins') return { at: 'fins' }
  if (kind === 'booster') return { at: before.left ? 'right' : 'left' }
  return { at: 'stack', index: after.stack.findIndex((part, i) => part !== before.stack[i]) }
}
