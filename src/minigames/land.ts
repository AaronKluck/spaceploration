import { Fog, Scene, Vector3, type Raycaster } from 'three'
import { LAND_LINES } from '../content/lines'
import { places, type LandTwist, type Place, type PlaceId } from '../content/places'
import { placeLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { planet } from '../world/planets'
import { sceneIn } from '../world/sky'
import { Jumper, LanderActor } from './landActors'
import { LandCamera } from './landCamera'
import { LandControls } from './landControls'
import { RockActors } from './landRockActors'
import { FIELD_EDGE, newRockField, type RockField } from './landRocks'
import { Landing, type News } from './landRules'
import { ground, landingRing } from './landScenery'
import { Steering } from './landSteering'

/** Add ?twist=rocks to the address to try a twist on any planet. */
const asked = new URLSearchParams(location.search).getAll('twist')

const CONFETTI = ['#ffc21f', '#e8402f', '#2f7de1', '#5fc256']

/** Hold to slow down, and touch the ground gently. */
export function landScreen(id: PlaceId): Screen {
  const place = places[id]
  const { world } = place
  const field = hasTwist(place, 'rocks') ? newRockField() : undefined
  const scene = landingSite(place, field)
  const landing = new Landing(place.land.gravity, world.air, field)
  const rocks = field && new RockActors(field, world.rock)
  if (rocks) scene.add(rocks.group)
  const lander = new LanderActor()
  const buddy = new Jumper(world.weight)
  const puffs = new Puffs(110)
  const dust = [world.ground, world.rock, '#ffffff']
  scene.add(lander.group, buddy.body, puffs.mesh)
  const view = new LandCamera(field && FIELD_EDGE)
  const controls = new LandControls(place, press, !!field)
  const steering = field && new Steering(landing, (screenX) => view.placeAt(screenX))
  later(500, () => say(placeLines(id).land))
  if (field) later(5300, () => landing.hovering && say(LAND_LINES.rocks))

  function press(down: boolean): void {
    show(landing.press(down))
  }

  function show(news?: News): void {
    if (!news) return
    if (news === 'chuteGood' || news === 'chuteLate') openChute(news)
    if (news === 'tooFast') bounce(news)
    if (news === 'hitRock') crash()
    if (news === 'landed') celebrate()
    if (news === 'again') startAgain()
  }

  function openChute(news: 'chuteGood' | 'chuteLate'): void {
    lander.openChute()
    play('puff')
    say(LAND_LINES[news])
  }

  function bounce(news: 'tooFast' | 'hitRock'): void {
    lander.tumble()
    kickUpDust()
    play('boing')
    say(LAND_LINES[news])
  }

  function crash(): void {
    rocks?.shatter()
    play('crunch')
    bounce('hitRock')
  }

  function startAgain(): void {
    lander.reset()
    rocks?.sweepUp()
  }

  function celebrate(): void {
    kickUpDust()
    puffs.burst(new Vector3(landing.x, 3, 0), 30, 6, 0.35, CONFETTI, 1.6)
    buddy.climbOut(landing.x)
    controls.finish()
    rocks?.finish()
    remember(save.landed, id)
    play('fanfare')
    say(placeLines(id).landed)
  }

  function kickUpDust(): void {
    puffs.burst(new Vector3(landing.x, landing.height + 0.2, 0), 26, 3.4, 0.7, dust)
  }

  /** The engine blows dust around when it is close to the ground. */
  function blowDust(): void {
    const off = () => Math.random() - 0.5
    puffs.add(new Vector3(landing.x + off() * 2, 0.2, off() * 2), new Vector3(off() * 5, 0.8, off() * 5), 0.5, 1, world.ground)
  }

  return {
    scene,
    camera: view.camera,
    ui: controls.ui,
    hold: press,
    tap(ray: Raycaster) {
      if (buddy.touchedBy(ray) && buddy.jump()) play('boing')
    },
    update(dt) {
      steering?.update()
      show(landing.update(dt))
      lander.update(landing, dt)
      if (buddy.update(dt)) puffs.burst(buddy.body.position, 8, 1.2, 0.3, dust)
      if (landing.firing && landing.height < 5) blowDust()
      rumble(landing.firing ? 0.45 : 0)
      controls.update(landing)
      view.update(landing, buddy.height, dt)
      rocks?.update(dt)
      if (field) controls.follow(view.screenAt(landing.x))
      puffs.update(dt)
    },
    dispose() {
      steering?.dispose()
      rumble(0)
      quiet()
    },
  }
}

const hasTwist = ({ land }: Place, twist: LandTwist): boolean => asked.includes(twist) || !!land.twists?.includes(twist)

function landingSite({ id, world }: Place, field?: RockField): Scene {
  const { scene } = sceneIn(world.sky, 400)
  light(scene, 9)
  if (world.haze) scene.fog = new Fog(world.haze, 30, 260)
  if (world.earthInSky) {
    const earth = planet('earth').group
    earth.scale.setScalar(5)
    earth.position.set(17, 27, -60)
    scene.add(earth)
  }
  const target = landingRing()
  target.position.x = field?.ring ?? 0
  scene.add(ground(id, world, !!field), target)
  return scene
}
