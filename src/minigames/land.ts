import { Fog, Group, MathUtils, PerspectiveCamera, Vector3, type Raycaster } from 'three'
import { LAND_LINES } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { placeLines } from '../content/script'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Flame, Puffs } from '../world/effects'
import { astronaut, parachute } from '../world/props'
import { planet } from '../world/planets'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { ground, landerModel } from './landScenery'

const START_HEIGHT = 26
const CHUTE_GREEN = { from: 23, to: 15 }
const THRUST = 5.2
const GAUGE_TOP = 9
/** The lander hovers this long the first time, while the instructions are read out. */
const HOVER_SECONDS = 5

type Mode = 'chute' | 'fall' | 'bounce' | 'landed'

/** Hold to slow down, and touch the ground gently. */
export function landScreen(id: PlaceId): Screen {
  const place = places[id]
  const rules = place.land
  const { scene } = sceneIn(rules.sky, 400)
  const camera = new PerspectiveCamera(40, 1, 0.1, 500)
  light(scene, 9)
  if (id === 'moon') {
    const earth = planet('earth')
    earth.group.scale.setScalar(5)
    earth.group.position.set(17, 27, -60)
    scene.add(earth.group)
  } else {
    scene.fog = new Fog('#e3b48c', 30, 260)
  }
  scene.add(ground(id, rules.ground, rules.rock))

  const lander = new Group()
  lander.add(landerModel())
  const flame = new Flame(1.1)
  flame.group.position.y = 0.55
  const canopy = parachute()
  canopy.position.y = 2.6
  canopy.scale.setScalar(1.5)
  lander.add(flame.group, canopy)
  scene.add(lander)
  const buddy = astronaut()
  buddy.visible = false
  scene.add(buddy)
  const puffs = new Puffs(110)
  scene.add(puffs.mesh)
  const dust = [rules.ground, rules.rock, '#ffffff']

  let mode: Mode = 'fall'
  let height = START_HEIGHT
  let speed = 0
  let firing = false
  let misses = 0
  let clock = 0
  let jump = 0
  let jumpSpeed = 0
  let chuteSize = 0
  let hover = HOVER_SECONDS

  /** Every miss makes the next try a bit easier. */
  const safeSpeed = () => 2.6 + misses * 0.9
  const gravity = () => rules.gravity * Math.max(0.55, 1 - misses * 0.12)

  const needle = el('div', { class: 'needle' })
  const gauge = el('div', { class: 'gauge' }, el('span', { class: 'fast' }, 'Too fast'), el('span', { class: 'slow' }, 'Just right'), needle)
  const fire = el('button', { class: 'big go fire' }, 'Hold to slow down')
  const digButton = el('button', { class: 'big go', onclick: () => go({ name: 'dig', id }) }, 'Dig for ice!')
  const corner = el('div', { class: 'corner' }, digButton)
  corner.hidden = true
  const ui = el(
    'div',
    { class: 'screen land' },
    el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id }) }, icon('back')),
    gauge,
    fire,
    corner,
  )
  fire.addEventListener('pointerdown', () => press(true))
  fire.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) press(true)
  })
  fire.addEventListener('keyup', () => press(false))
  fire.addEventListener('contextmenu', (e) => e.preventDefault())

  function start(): void {
    mode = rules.parachute ? 'chute' : 'fall'
    height = START_HEIGHT
    speed = rules.parachute ? 3.2 : 1
    chuteSize = 0
    lander.rotation.set(0, 0, 0)
    lander.position.x = 0
    fire.textContent = rules.parachute ? 'Open parachute!' : 'Hold to slow down'
  }

  function press(down: boolean): void {
    if (down && mode === 'fall') hover = 0
    if (mode === 'chute') {
      if (down && height < CHUTE_GREEN.from) openChute(true)
      return
    }
    firing = down && mode === 'fall'
    fire.classList.toggle('down', firing)
  }

  function openChute(onTime: boolean): void {
    mode = 'fall'
    speed = 2.4
    chuteSize = 0.01
    play('puff')
    say(onTime ? LAND_LINES.chuteGood : LAND_LINES.chuteLate)
    fire.textContent = 'Hold to slow down'
  }

  function touchDown(): void {
    height = 0
    firing = false
    fire.classList.remove('down')
    puffs.burst(new Vector3(0, 0.2, 0), 26, 3.4, 0.7, dust)
    if (speed <= safeSpeed()) return succeed()
    misses++
    mode = 'bounce'
    clock = 0
    speed = -Math.min(6, speed * 0.8)
    play('boing')
    say(LAND_LINES.tooFast)
  }

  function succeed(): void {
    mode = 'landed'
    remember(save.landed, id)
    play('fanfare')
    say(placeLines(id).landed)
    buddy.visible = true
    buddy.position.set(2.1, 0, 1.6)
    gauge.hidden = fire.hidden = true
    corner.hidden = false
    puffs.burst(new Vector3(0, 3, 0), 30, 6, 0.35, ['#ffc21f', '#e8402f', '#2f7de1', '#5fc256'], 1.6)
  }

  function hop(): void {
    if (jump > 0) return
    play('boing')
    // A real jump leaves the ground at the same speed everywhere. Gravity does the rest.
    jumpSpeed = 3.1
    jump = 0.001
  }

  start()
  later(500, () => say(placeLines(id).land))

  const look = new Vector3(0, START_HEIGHT, 0)
  const wantLook = new Vector3()
  let distance = 15

  return {
    scene,
    camera,
    ui,
    hold: press,
    tap(ray: Raycaster) {
      if (mode === 'landed' && ray.intersectObject(buddy, true).length) hop()
    },
    update(dt) {
      clock += dt
      hover -= dt
      if (hover > 0) lander.position.x = Math.sin(clock * 1.4) * 0.25
      else if (mode === 'chute') {
        speed = Math.min(7, speed + 1.2 * dt)
        height -= speed * dt
        const green = height < CHUTE_GREEN.from
        fire.classList.toggle('hint', green)
        if (height < CHUTE_GREEN.to) openChute(false)
      } else if (mode === 'fall') {
        fire.classList.remove('hint')
        const pull = gravity() * (canopy.visible && height > 9 ? 0.25 : 1)
        speed += (pull - (firing ? THRUST : 0)) * dt
        // Never shoot back up into space.
        speed = Math.max(speed, height > START_HEIGHT - 2 ? 0.4 : -1.2)
        height -= speed * dt
        if (firing && height < 5) puffs.add(new Vector3((Math.random() - 0.5) * 2, 0.2, (Math.random() - 0.5) * 2), new Vector3((Math.random() - 0.5) * 5, 0.8, (Math.random() - 0.5) * 5), 0.5, 1, rules.ground)
        if (height <= 0) touchDown()
      } else if (mode === 'bounce') {
        speed += 4 * dt
        height = Math.max(0, height - speed * dt)
        if (height === 0 && speed > 0) speed *= -0.45
        lander.rotation.z += dt * 3.4 * Math.exp(-clock * 0.8)
        if (clock > 3.2) start()
      }

      if (canopy.visible || chuteSize) chuteSize = rules.parachute && chuteSize ? Math.min(1, chuteSize + dt * 3) : 0
      // The parachute lets go near the ground.
      canopy.visible = chuteSize > 0 && height > 7 && mode === 'fall'
      canopy.scale.setScalar(1.5 * Math.max(0.01, chuteSize))
      lander.position.y = height
      flame.power(firing ? 1 : 0)
      rumble(firing ? 0.45 : 0)

      if (buddy.visible) {
        if (jump > 0) {
          jumpSpeed -= 9.8 * rules.weight * dt
          jump = Math.max(0, jump + jumpSpeed * dt)
          if (jump === 0) puffs.burst(buddy.position, 8, 1.2, 0.3, dust)
        }
        buddy.position.y = jump
        buddy.rotation.y = 0.2 + Math.sin(clock * 1.2) * 0.25
      }

      gauge.style.setProperty('--safe', `${(1 - safeSpeed() / GAUGE_TOP) * 100}%`)
      needle.style.top = `${(1 - MathUtils.clamp(speed / GAUGE_TOP, 0, 1)) * 100}%`

      // Close to the ground, frame the landing spot. High up, follow the lander.
      const landed = mode === 'landed'
      wantLook.set(landed ? 1 : 0, landed ? 1.7 + jump * 0.35 : height * 0.86 + 1.6, 0)
      const want = landed ? 9 : 11 + Math.min(6, height * 0.5)
      look.lerp(wantLook, 1 - Math.exp(-5 * dt))
      distance = MathUtils.damp(distance, Math.max(want, want / Math.max(0.6, camera.aspect)), 2.5, dt)
      camera.position.set(look.x, look.y + distance * 0.16, distance)
      camera.lookAt(look)
      // Keep the landing spot above the button.
      camera.setViewOffset(innerWidth, innerHeight, 0, landed ? 0 : innerHeight * 0.1, innerWidth, innerHeight)
      puffs.update(dt)
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}
