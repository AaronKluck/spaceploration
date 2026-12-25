import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { MAP_LINES } from '../content/lines'
import type { PlaceId } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { calm, later, newScene, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Puffs } from '../world/effects'
import { light, stars } from '../world/toy'
import { BODIES, bodyModel, canVisit, EARTH_REAL, MOON_DISTANCE, type Body, type BodyId } from './bodies'
import { RealScale } from './realScale'
import { flightPath, Trip } from './trip'

type View = 'easy' | 'real' | 'zoomed'

interface Shot {
  look: Vector3
  from: Vector3
  distance: number
  /** How much must fit across the screen. */
  width: number
}

const MORPH_SECONDS = 3.2
const TRIP_DISTANCE = 9
const SHOTS: Record<View, Shot> = {
  easy: { look: new Vector3(0.3, 0.2, 0), from: new Vector3(0, 0.1, 1), distance: 15.5, width: 17.6 },
  real: { look: new Vector3(-0.6, -0.6, 0), from: new Vector3(0, 0.62, 1), distance: 17, width: 17 },
  zoomed: {
    look: EARTH_REAL.clone().setX(EARTH_REAL.x + MOON_DISTANCE / 2),
    from: new Vector3(0, 0.12, 1),
    distance: 0.052,
    width: 0.027,
  },
}
const TRAVEL_TIMES = [
  ['The Moon', '3 days'],
  ['Mars', '7 months'],
  ['The next star', 'More than 70,000 years!'],
]

/** Pick where to go, or see how big space really is. */
export function map(travelTo?: PlaceId): Screen {
  const scene = newScene('#1b1147')
  const camera = new PerspectiveCamera(38, 1, 0.1, 500)
  light(scene, 14).castShadow = false
  const sky = stars(200, 320)
  const extras = new RealScale()
  const puffs = new Puffs(90)
  scene.add(sky.mesh, extras.group, puffs.mesh)

  const goal: BodyId | null = save.earned.includes('marsFuel') ? null : save.earned.includes('iceFuel') ? 'mars' : 'moon'
  const bodies = BODIES.map((body) => {
    const { group, ball } = bodyModel(body.id)
    group.userData.body = body.id
    ball.rotation.y = body.turn
    scene.add(group)
    const pin = makePin(body, () => choose(body.id))
    pin.classList.toggle('hint', body.id === goal)
    return { ...body, group, ball, pin }
  })
  const find = (id: BodyId) => bodies.find((b) => b.id === id)!

  let view: View = 'easy'
  let morph = 0
  let trip: Trip | null = null
  let arrived = false

  const ui = el(
    'div',
    { class: 'screen map', 'data-view': 'easy' },
    el('div', { class: 'pins' }, ...bodies.map((b) => b.pin)),
    timesPanel(),
    el('button', { class: 'round top-left', label: 'Back to the start', onclick: () => go({ name: 'title' }) }, icon('back')),
    el(
      'div',
      { class: 'views' },
      el('button', { class: 'only-easy', onclick: () => setView('real') }, 'Show the real size'),
      el('button', { class: 'only-real', onclick: () => setView('zoomed') }, 'Zoom in on Earth'),
      el('button', { class: 'only-zoomed', onclick: () => setView('real') }, 'Zoom out'),
      el('button', { class: 'not-easy go', onclick: () => setView('easy') }, 'Back to the easy map'),
    ),
    el('button', { class: 'skip', onclick: arrive }, 'Skip'),
  )

  function setView(next: View): void {
    view = ui.dataset.view = next
    play('tap')
    if (next === 'easy') quiet()
    else say(MAP_LINES[next])
  }

  function choose(id: BodyId): void {
    if (trip || view !== 'easy') return
    if (id !== 'moon' && id !== 'mars') {
      play('tap')
      return say(id === 'earth' || id === 'sun' ? MAP_LINES[id] : MAP_LINES.mystery)
    }
    if (canVisit(id)) {
      play('tap')
      return go({ name: 'hangar', target: id })
    }
    play('thunk')
    say(MAP_LINES.marsLocked)
  }

  function startTrip(to: PlaceId): void {
    const a = find('earth')
    const b = find(to)
    // The way to Mars arcs over the Moon.
    const path = flightPath(a.easy, a.easySize, b.easy, b.easySize, to === 'mars' ? 2.2 : 1)
    trip = new Trip(scene, save.design, path, puffs)
    ui.classList.add('flying', 'can-skip')
  }

  function arrive(): void {
    if (!travelTo || arrived) return
    arrived = true
    remember(save.visited, travelTo)
    play('sparkle')
    go({ name: 'place', id: travelTo })
  }

  if (travelTo) startTrip(travelTo)
  else later(500, () => say(greeting()))

  // ---------- Every frame ----------

  function placeBodies(dt: number, realness: number): void {
    for (const b of bodies) {
      b.group.position.lerpVectors(b.easy, b.real, realness)
      b.group.scale.setScalar(powerLerp(b.easySize, b.realSize, realness))
      b.ball.rotation.y += b.spin * dt
    }
  }

  const look = SHOTS.easy.look.clone()
  const from = SHOTS.easy.from.clone()
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
  let distance = SHOTS.easy.distance

  function moveCamera(dt: number): void {
    const shot = SHOTS[view]
    const want = trip ? TRIP_DISTANCE : Math.max(shot.distance, shot.width / (2 * half * camera.aspect))
    const hurry = calm.matches ? 99 : 1
    const k = 1 - Math.exp(-(view === 'zoomed' ? 3.4 : 2.4) * hurry * dt)
    look.lerp(trip ? trip.rocket.position : shot.look, k)
    from.lerp(shot.from, k)
    distance = powerLerp(distance, want, 1 - Math.exp(-1.5 * hurry * dt))
    camera.position.copy(from).setLength(distance).add(look)
    camera.near = Math.max(0.0002, distance * 0.02)
    camera.updateProjectionMatrix()
    camera.lookAt(look)
    camera.updateMatrixWorld()
    sky.mesh.position.copy(camera.position)
  }

  const spot = new Vector3()

  function placePins(realness: number): void {
    const isReal = realness > 0.5
    for (const b of bodies) {
      const away = b.group.position.distanceTo(camera.position)
      const radius = ((b.group.scale.x / (away * half)) * innerHeight) / 2
      spot.copy(b.group.position).project(camera)
      const x = ((spot.x + 1) / 2) * innerWidth
      const y = ((1 - spot.y) / 2) * innerHeight
      const offScreen = spot.z > 1 || x < -40 || x > innerWidth + 40 || y < -40 || y > innerHeight + 40
      b.pin.classList.toggle('gone', offScreen || (b.id === 'sun' && !isReal) || (b.secret && realness > 0.2))
      b.pin.classList.toggle('tiny', isReal)
      // At real size Earth and the Moon share a spot, so one label goes up and one down.
      b.pin.classList.toggle('above', isReal && b.id === 'moon')
      b.pin.style.transform = `translate(${x}px, ${y}px)`
      b.pin.style.setProperty('--r', `${Math.max(radius, 9)}px`)
    }
  }

  return {
    scene,
    camera,
    ui,
    tap(ray) {
      let node: Object3D | null = ray.intersectObjects(bodies.map((b) => b.group), true)[0]?.object ?? null
      while (node && !node.userData.body) node = node.parent
      if (node) choose(node.userData.body as BodyId)
    },
    update(dt) {
      const change = calm.matches ? 1 : dt / MORPH_SECONDS
      morph = MathUtils.clamp(morph + (view === 'easy' ? -change : change), 0, 1)
      const realness = MathUtils.smootherstep(morph, 0, 1)
      placeBodies(dt, realness)
      trip?.update(dt)
      if (trip?.done) arrive()
      moveCamera(dt)
      extras.show(realness, MathUtils.smoothstep(-Math.log10(distance), 0.6, 1.2))
      puffs.update(dt)
      placePins(realness)
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}

/** Blends by powers, so shrinking from huge to tiny feels even the whole way. */
const powerLerp = (a: number, b: number, t: number): number => Math.exp(MathUtils.lerp(Math.log(a), Math.log(b), t))

function greeting(): Line {
  if (save.earned.includes('marsFuel')) return MAP_LINES.done
  return save.earned.includes('iceFuel') ? MAP_LINES.marsOpen : MAP_LINES.first
}

function makePin(body: Body, onclick: () => void): HTMLButtonElement {
  const locked = (body.id === 'moon' || body.id === 'mars') && !canVisit(body.id)
  return el(
    'button',
    { class: `pin ${body.secret || locked ? 'locked' : ''}`, label: body.secret ? 'A mystery world' : body.name, onclick },
    el('span', { class: 'dot' }),
    el('span', { class: 'name' }, (locked || body.secret) && icon('lock'), body.secret ? '???' : body.name),
  )
}

function timesPanel(): HTMLElement {
  const rows = TRAVEL_TIMES.map(([where, time]) => el('div', {}, el('dt', {}, where), el('dd', {}, time)))
  return el(
    'div',
    { class: 'panel times' },
    el('h2', {}, 'How long to fly there?'),
    el('dl', {}, ...rows),
    el('p', { class: 'badge', 'data-level': 'known' }, el('span', { class: 'icon' }, TRUTH.known.icon), TRUTH.known.label),
  )
}
