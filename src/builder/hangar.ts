import { Color, Fog, MathUtils, Vector3 } from 'three'
import { HANGAR_LINES, HINT_LINES, OUTCOME_LINES, PART_INFO, SHORT_LINES, SPACE_LINES, STAR_LINES } from '../content/lines'
import { places, type RocketGoal } from '../content/places'
import { missions } from '../content/trays'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { save, store } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn, spaceSky } from '../world/sky'
import { nextStep } from './advice'
import { HangarCamera } from './hangarCamera'
import { HangarUi } from './hangarUi'
import { Launch } from './launch'
import { launchSite, PAD_HEIGHT } from './launchSite'
import { fly, type Design, type OutcomeKind, type PartKind } from './rules'
import { buildFor, loseStar, neatness, praise, winStars } from './stars'
import { Workshop } from './workshop'

const HAZE = new Color('#d6eaf6')
/** Seen from space, Earth's edge glows blue. */
const EDGE = new Color('#79bbff')
const COUNT_FROM = 3
const COUNT_SECONDS = 0.75
/** Each part is only introduced once per visit to the game. */
const introduced = new Set<PartKind>()

/** Build a rocket out of pieces, then launch it. */
export function hangar(target: RocketGoal): Screen {
  const goal = places[target]
  const { tray, answer, idea } = missions[target]
  const build = buildFor(target)
  const { scene, sky: day } = sceneIn('day', 900)
  const night = spaceSky(900)
  const haze = new Fog(HAZE.clone(), 30, 330)
  scene.fog = haze
  const view = new HangarCamera()
  const { camera } = view
  const sun = light(scene, 13, new Vector3(-8, 9, 6))
  const sunOffset = sun.position.clone()
  const puffs = new Puffs(160)
  const site = launchSite()
  scene.add(night.mesh, site.group, puffs.mesh)

  const ui = new HangarUi(target, tray, {
    add: (kind) => building() && !shop.busy && shop.add(kind),
    hold: (kind) => building() && shop.take(kind),
    help: () => building() && !shop.busy && help(),
    launch,
    skip: () => flight?.outcome === 'ok' && leave(),
  })
  const shop = new Workshop(scene, puffs, tray, {
    changed(design) {
      build.design = design
      store()
      helpedWith = null
      ui.refresh(design)
      showStars()
    },
    added: introduce,
    refused(kind) {
      play('thunk')
      ui.refuse(kind)
    },
    holding: (on) => ui.setHolding(on),
  })
  const { rocket } = shop
  let countdown = -1
  let starsWon = 0
  let flight: { show: Launch; outcome: OutcomeKind; told: boolean; ionSeen: boolean; cheered: boolean } | null = null
  let leaving = false
  let heardIdea = false
  /** The rocket that the last hint was about. Hearing it again is free. */
  let helpedWith: Design | null = null

  const building = () => countdown < 0 && !flight

  function introduce(kind: PartKind): void {
    if (introduced.has(kind)) return
    introduced.add(kind)
    say(PART_INFO[kind].about)
  }

  /** First the idea, for free. After that, each new step costs a star. */
  function help(): void {
    if (!heardIdea) {
      heardIdea = true
      ui.offerSteps()
      return say(idea)
    }
    const step = fly(save.design, goal).kind === 'ok' ? null : nextStep(save.design, answer)
    if (!step) return say(HINT_LINES.ready)
    if (helpedWith !== save.design) dimStar()
    helpedWith = save.design
    shop.suggest(step)
    if (step.do === 'add') ui.suggest(step.kind)
    say(HINT_LINES[step.do])
  }

  function dimStar(): void {
    loseStar(build)
    showStars()
  }

  function showStars(): void {
    ui.showStars(build.lit, neatness(save.design, answer))
  }

  // ---------- Launching ----------

  function launch(): void {
    if (!building() || shop.busy) return
    const { kind } = fly(save.design, goal)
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
    const outcome = fly(save.design, goal).kind
    ui.setFlying(true, outcome === 'ok')
    if (outcome === 'ok') starsWon = winStars(build, neatness(save.design, answer))
    flight = { show: new Launch(scene, rocket, shop.model, save.design, outcome, puffs), outcome, told: false, ionSeen: false, cheered: false }
  }

  function flightStep(dt: number): void {
    if (!flight) return
    const { show: launchShow, outcome } = flight
    launchShow.update(dt)
    // Without enough sunlight, it is about to stop.
    if (launchShow.ionInSpace && !launchShow.asleep && !flight.ionSeen) {
      flight.ionSeen = true
      say(SPACE_LINES.ion)
    }
    if (launchShow.sailInSpace && !flight.ionSeen) {
      flight.ionSeen = true
      say(SPACE_LINES.sail)
    }
    if (launchShow.fusionInSpace && !flight.ionSeen) {
      flight.ionSeen = true
      say(SPACE_LINES.fusion)
    }
    if (launchShow.failed && !flight.told) {
      flight.told = true
      explain(outcome)
    }
    if (launchShow.away && !flight.cheered) celebrate()
    if (launchShow.over) backToPad()
  }

  function celebrate(): void {
    flight!.cheered = true
    ui.celebrate(starsWon)
    play('fanfare')
    say(STAR_LINES[praise(save.design, answer, starsWon)])
    later(5200, leave)
  }

  function explain(outcome: OutcomeKind): void {
    if (outcome === 'ok') return
    dimStar()
    say(outcome === 'short' ? SHORT_LINES[target] : OUTCOME_LINES[outcome])
    if (outcome === 'noEngine' || outcome === 'noFuel' || outcome === 'noOxygen' || outcome === 'tooHeavy' || outcome === 'tooHot') play('whoops')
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

  function moveCamera(dt: number): void {
    if (flight) view.watchFlight(flight.show, dt)
    else view.watchPad(shop.height, dt)
    sun.target.position.copy(view.look)
    sun.position.copy(view.look).add(sunOffset)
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

  save.design = build.design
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
    resize: () => void (view.room = ui.roomForRocket()),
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
