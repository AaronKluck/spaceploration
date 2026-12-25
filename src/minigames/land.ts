import { Fog, MathUtils, PerspectiveCamera, Scene, Vector3, type Raycaster } from 'three'
import { LAND_LINES } from '../content/lines'
import { places, type PlaceId, type World } from '../content/places'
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
import { LandControls } from './landControls'
import { Landing, START_HEIGHT, type News } from './landRules'
import { ground } from './landScenery'

const CONFETTI = ['#ffc21f', '#e8402f', '#2f7de1', '#5fc256']

/** Hold to slow down, and touch the ground gently. */
export function landScreen(id: PlaceId): Screen {
  const place = places[id]
  const { world } = place
  const scene = landingSite(id, world)
  const landing = new Landing(place.land.gravity, world.air)
  const lander = new LanderActor()
  const buddy = new Jumper(world.weight)
  const puffs = new Puffs(110)
  scene.add(lander.group, buddy.body, puffs.mesh)
  const view = new LandCamera()
  const controls = new LandControls(place, press)
  later(500, () => say(placeLines(id).land))

  function press(down: boolean): void {
    show(landing.press(down))
  }

  function show(news?: News): void {
    if (!news) return
    if (news === 'chuteGood' || news === 'chuteLate') openChute(news)
    if (news === 'tooFast') bounce(news)
    if (news === 'landed') celebrate()
    if (news === 'again') lander.reset()
  }

  function openChute(news: 'chuteGood' | 'chuteLate'): void {
    lander.openChute()
    play('puff')
    say(LAND_LINES[news])
  }

  function bounce(news: 'tooFast'): void {
    lander.tumble()
    kickUpDust()
    play('boing')
    say(LAND_LINES[news])
  }

  function celebrate(): void {
    kickUpDust()
    puffs.burst(new Vector3(0, 3, 0), 30, 6, 0.35, CONFETTI, 1.6)
    buddy.climbOut(0)
    controls.finish()
    remember(save.landed, id)
    play('fanfare')
    say(placeLines(id).landed)
  }

  function kickUpDust(): void {
    puffs.burst(new Vector3(0, 0.2, 0), 26, 3.4, 0.7, [world.ground, world.rock, '#ffffff'])
  }

  /** The engine blows dust around when it is close to the ground. */
  function blowDust(): void {
    const off = () => Math.random() - 0.5
    puffs.add(new Vector3(off() * 2, 0.2, off() * 2), new Vector3(off() * 5, 0.8, off() * 5), 0.5, 1, world.ground)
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
      show(landing.update(dt))
      lander.update(landing, dt)
      if (buddy.update(dt)) puffs.burst(buddy.body.position, 8, 1.2, 0.3, [world.ground, world.rock, '#ffffff'])
      if (landing.firing && landing.height < 5) blowDust()
      rumble(landing.firing ? 0.45 : 0)
      controls.update(landing)
      view.update(landing, buddy.height, dt)
      puffs.update(dt)
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}

function landingSite(id: PlaceId, world: World): Scene {
  const { scene } = sceneIn(world.sky, 400)
  light(scene, 9)
  if (world.haze) scene.fog = new Fog(world.haze, 30, 260)
  if (world.earthInSky) {
    const earth = planet('earth').group
    earth.scale.setScalar(5)
    earth.position.set(17, 27, -60)
    scene.add(earth)
  }
  scene.add(ground(id, world))
  return scene
}

/** High up, it follows the lander. Close to the ground, it frames the landing spot. */
class LandCamera {
  readonly camera = new PerspectiveCamera(40, 1, 0.1, 500)
  private readonly look = new Vector3(0, START_HEIGHT, 0)
  private readonly wantLook = new Vector3()
  private distance = 15

  update({ mode, height }: Landing, jump: number, dt: number): void {
    const landed = mode === 'landed'
    if (landed) this.wantLook.set(1, 1.7 + jump * 0.35, 0)
    else this.wantLook.set(0, height * 0.86 + 1.6, 0)
    this.look.lerp(this.wantLook, 1 - Math.exp(-5 * dt))
    // Back up to keep a very high jump in view.
    const want = landed ? 9 + Math.max(0, jump - 4) * 1.6 : 11 + Math.min(6, height * 0.5)
    this.distance = MathUtils.damp(this.distance, want / MathUtils.clamp(this.camera.aspect, 0.6, 1), 2.5, dt)
    this.aim(landed ? 0 : 0.1)
  }

  /** `lift` raises the picture, to keep the landing spot above the button. */
  private aim(lift: number): void {
    this.camera.position.set(this.look.x, this.look.y + this.distance * 0.16, this.distance)
    this.camera.lookAt(this.look)
    this.camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lift, innerWidth, innerHeight)
  }
}
