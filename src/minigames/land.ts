import { Fog, Scene, Vector3, type Group, type Raycaster } from 'three'
import { LAND_LINES } from '../content/lines'
import { jumpsFromEarth, withGround, type Place, type PlaceId } from '../content/places'
import { groundLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { Jumper, LanderActor } from './landActors'
import { LandCamera } from './landCamera'
import { Cliff } from './landCliff'
import { LandControls } from './landControls'
import { leftBehind } from './landLeftBehind'
import { mazeAt } from './landLevel'
import { COLUMNS, newMaze, ROW, type Maze } from './landMaze'
import { BUMP_CELLS, Landing, type News } from './landRules'
import { EYE, ground, landingRing, neighbor } from './landScenery'
import { Steering } from './landSteering'

/** From the front, so the shadows on the cliff do not look like walls. */
const SUN = new Vector3(-4, 7, 12)
/** Add ?ledges=3 to the address to try more or fewer ledges on any planet. */
const asked = Number(new URLSearchParams(location.search).get('ledges'))

/** How far away the sky is. It must be behind the neighbor. */
const SKY = 800

const CONFETTI = ['#ffc21f', '#e8402f', '#2f7de1', '#5fc256']

/** Find the way down the cliff, save some fuel, and touch the ground gently. */
export function landScreen(id: PlaceId): Screen {
  const place = withGround(id)
  const { world } = place
  const maze = asked ? newMaze(asked) : mazeAt(jumpsFromEarth(id))
  const { scene, far } = landingSite(place, maze)
  const cliff = new Cliff(maze, world)
  const landing = new Landing(place.land.gravity, world.air, maze)
  const lander = new LanderActor()
  const buddy = new Jumper(world)
  const puffs = new Puffs(110)
  const dust = [world.ground, world.rock, '#ffffff']
  scene.add(cliff.group, lander.group, lander.chute, buddy.body, puffs.mesh)
  const view = new LandCamera()
  const controls = new LandControls(place, press)
  const steering = new Steering(landing, view.placeAt, controls.fire)
  later(500, () => say(groundLines(place).land))
  later(5300, () => landing.mode === 'ready' && say(LAND_LINES.look))

  function press(down: boolean): void {
    show(landing.press(down))
  }

  function show(news?: News): void {
    if (!news) return
    if (news === 'chuteGood' || news === 'chuteLate') openChute(news)
    if (news === 'bump') bump()
    if (news === 'noFuel' || news === 'deadEnd' || news === 'tooFast') miss(news)
    if (news === 'landed') celebrate()
    if (news === 'again') startAgain()
  }

  function openChute(news: 'chuteGood' | 'chuteLate'): void {
    lander.openChute()
    play('puff')
    say(LAND_LINES[news])
  }

  function bump(): void {
    cliff.knock(landing.x, landing.height + 1, BUMP_CELLS)
    play('crunch')
    say(LAND_LINES.bump)
  }

  function miss(news: 'noFuel' | 'deadEnd' | 'tooFast'): void {
    cliff.knock(landing.x, landing.height + 1, 0)
    lander.tumble()
    kickUpDust()
    play('boing')
    say(LAND_LINES[news])
  }

  function startAgain(): void {
    lander.reset()
    cliff.showWay(landing.hint)
    if (landing.hint.length) say(LAND_LINES.hint)
  }

  function celebrate(): void {
    kickUpDust()
    puffs.burst(new Vector3(landing.x, 3, 0), 30, 6, 0.35, CONFETTI, 1.6)
    buddy.climbOut(landing.x)
    controls.finish()
    cliff.finish()
    remember(save.landed, id)
    play('fanfare')
    say(groundLines(place).landed)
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
      if (world.tumbles) tumble(far, dt)
      show(landing.update(dt))
      lander.update(landing, dt)
      if (buddy.update(dt)) puffs.burst(buddy.body.position, 8, 1.2, 0.3, dust)
      if (landing.firing && landing.height < 5) blowDust()
      rumble(landing.firing ? 0.45 : 0)
      view.update(landing, buddy.height, dt)
      far.position.copy(view.camera.position).sub(EYE)
      controls.update(landing, view.screenAt(landing.column === undefined ? landing.x : COLUMNS[landing.column]))
      cliff.update(dt)
      puffs.update(dt)
    },
    dispose() {
      steering.dispose()
      rumble(0)
      quiet()
    },
  }
}

/** Turns the sky much faster than it really does, or he would not notice. */
function tumble(far: Group, dt: number): void {
  far.rotation.z += dt * 0.11
  far.rotation.x = Math.sin(far.rotation.z * 0.7) * 0.12
}

/** `far` is the sky and everything in it. */
function landingSite({ id, world }: Place, { rows, ring }: Maze): { scene: Scene; far: Group } {
  const { scene, sky } = sceneIn(world.sky, SKY)
  const middle = (rows * ROW) / 2
  const sun = light(scene, middle + 9, SUN)
  sun.position.y += middle
  sun.target.position.y = middle
  if (world.haze) scene.fog = new Fog(world.haze, 60, 260)
  if (world.inSky) sky.mesh.add(neighbor(world.inSky))
  const target = landingRing()
  target.position.x = COLUMNS[ring]
  scene.add(ground(id, world), target)
  if (world.leftBehind) scene.add(leftBehind(COLUMNS[ring]))
  return { scene, far: sky.mesh }
}
