import { Color, Fog, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { HANGAR_LINES, OUTCOME_LINES, PART_INFO, SHORT_LINES } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn, spaceSky } from '../world/sky'
import { recipe } from './advice'
import { HangarUi } from './hangarUi'
import { Launch } from './launch'
import { launchSite, PAD_HEIGHT } from './launchSite'
import { fly, STARTING_PARTS, type OutcomeKind, type PartKind } from './rules'
import { Workshop } from './workshop'

const HAZE = new Color('#d6eaf6')
/** Seen from space, Earth's edge glows blue. */
const EDGE = new Color('#79bbff')
const COUNT_FROM = 3
const COUNT_SECONDS = 0.75
/** Each part is only introduced once per visit to the game. */
const introduced = new Set<PartKind>()

/** Build a rocket out of pieces, then launch it. */
export function hangar(target: PlaceId): Screen {
  const { need } = places[target]
  const unlocked: PartKind[] = [...STARTING_PARTS, ...save.earned]
  const { scene, sky: day } = sceneIn('day', 900)
  const night = spaceSky(900)
  const haze = new Fog(HAZE.clone(), 30, 330)
  scene.fog = haze
  const camera = new PerspectiveCamera(34, 1, 0.1, 1000)
  const sun = light(scene, 13, new Vector3(-8, 9, 6))
  const sunOffset = sun.position.clone()
  const puffs = new Puffs(160)
  const site = launchSite()
  scene.add(night.mesh, site.group, puffs.mesh)

  const ui = new HangarUi(target, unlocked, {
    add: (kind) => building() && !shop.busy && shop.add(kind),
    hold: (kind) => building() && shop.hold(kind),
    help: () => building() && !shop.busy && shop.follow(recipe(unlocked, need)),
    launch,
    skip: () => flight?.outcome === 'ok' && leave(),
  })
  const shop = new Workshop(scene, puffs, {
    changed: (design) => ui.refresh(design),
    added: introduce,
    refused(kind) {
      play('thunk')
      ui.refuse(kind)
    },
    holding: (on) => ui.setHolding(on),
  })
  const { rocket } = shop
  let countdown = -1
  let flight: { show: Launch; outcome: OutcomeKind; told: boolean } | null = null
  let leaving = false

  const building = () => countdown < 0 && !flight

  function introduce(kind: PartKind): void {
    if (introduced.has(kind)) return
    introduced.add(kind)
    say(PART_INFO[kind].about)
  }

  // ---------- Launching ----------

  function launch(): void {
    if (!building() || shop.busy) return
    const { kind } = fly(save.design, need)
    if (kind === 'empty' || kind === 'noCabin') {
      play('thunk')
      say(OUTCOME_LINES[kind])
      return ui.hintAfterFailing(save.design)
    }
    quiet()
    shop.faceFront()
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
    flight = { show: new Launch(scene, rocket, shop.model, save.design, outcome, puffs), outcome, told: false }
  }

  function flightStep(dt: number): void {
    if (!flight) return
    const { show: launchShow, outcome } = flight
    launchShow.update(dt)
    if (launchShow.failed && !flight.told) {
      flight.told = true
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
    const failed = !!flight
    flight = null
    rocket.position.set(0, PAD_HEIGHT, 0)
    rocket.rotation.set(0, 0, 0)
    ui.setFlying(false)
    shop.show(save.design)
    if (failed) ui.hintAfterFailing(save.design)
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
    const tall = Math.max(2.6, shop.height)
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
    haze.color.copy(HAZE).lerp(EDGE, height)
    haze.near = MathUtils.lerp(30, 160, height)
    haze.far = MathUtils.lerp(330, 920, height)
    day.fade(1 - height)
    night.fade(height)
    day.mesh.position.copy(camera.position)
    night.mesh.position.copy(camera.position)
  }

  backToPad()
  later(500, () => building() && say(HANGAR_LINES[target]))

  return {
    scene,
    camera,
    ui: ui.root,
    tap: (ray) => building() && shop.tap(ray),
    grab: (ray) => building() && shop.grab(ray),
    drag: (dx, _, ray) => shop.drag(dx, ray),
    drop: () => shop.drop(),
    update(dt) {
      if (flight) flightStep(dt)
      else shop.update(dt)
      if (countdown >= 0) countStep(dt)
      site.swing(!building(), dt)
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
