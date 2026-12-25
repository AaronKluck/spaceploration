import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { LOCKED_LINES, MAP_LINES, NEXT_LINES, PART_INFO } from '../content/lines'
import { CLOUD_BALLOON, FUEL_STOP, SUN_SHIELD } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { calm, later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { hush, quiet, say, type Line } from '../narration/narrator'
import { Card } from '../places/card'
import { remember, save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { Belt } from './belt'
import { BODIES, bodyModel, EARTH_REAL, MOON_DISTANCE, type Body, type BodyId } from './bodies'
import { cloudBalloon } from './cloudBalloon'
import { fuelStop } from './fuelStop'
import { canVisit, isPlace, nextPlace, sideTrip, startFor } from './goals'
import { RealScale } from './realScale'
import { sunShield } from './sunShield'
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
  real: { look: new Vector3(3.4, -0.6, -1.5), from: new Vector3(0, 0.62, 1), distance: 25, width: 28 },
  zoomed: {
    look: EARTH_REAL.clone().setX(EARTH_REAL.x + MOON_DISTANCE / 2),
    from: new Vector3(0, 0.12, 1),
    distance: 0.052,
    width: 0.027,
  },
}
const TRAVEL_TIMES = [
  ['The Moon', '3 days'],
  ['Venus', 'Almost 4 months'],
  ['Mars', '7 months'],
  ['Vesta', 'Almost 4 years'],
  ['Mercury', 'More than 6 years'],
  ['The next star', 'More than 70,000 years!'],
]

/** Pick where to go, or see how big space really is. */
export function map(travelTo?: PlaceId): Screen {
  const { scene, sky } = sceneIn('space', 200)
  const camera = new PerspectiveCamera(38, 1, 0.1, 500)
  light(scene, 14).castShadow = false
  const extras = new RealScale()
  const puffs = new Puffs(90)
  const belt = new Belt()
  scene.add(extras.group, belt.rocks, puffs.mesh)

  const goal = nextPlace()
  // A tall screen has room above and below, so spread the worlds out that way.
  const spread = new Vector3(1, innerHeight > innerWidth ? 3 : 1, 1)
  const bodies = BODIES.map((body) => {
    const { group, ball } = bodyModel(body.id)
    group.userData.body = body.id
    ball.rotation.y = body.turn
    scene.add(group)
    const pin = makePin(body, () => choose(body.id))
    pin.classList.toggle('hint', body.id === goal)
    return { ...body, easy: body.easy.clone().multiply(spread), group, ball, pin }
  })
  const find = (id: BodyId) => bodies.find((b) => b.id === id)!
  if (save.earned.includes(FUEL_STOP)) find('ceres').ball.add(fuelStop())
  if (save.earned.includes(CLOUD_BALLOON)) find('venus').ball.add(cloudBalloon())
  if (save.earned.includes(SUN_SHIELD)) find('mercury').group.add(sunShield())

  let view: View = 'easy'
  let morph = 0
  let trip: Trip | null = null
  let arrived = false
  const choice = new Card(() => {
    quiet()
    hush()
  })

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
    choice.root,
    el('button', { class: 'skip', onclick: arrive }, 'Skip'),
  )

  function setView(next: View): void {
    choice.close()
    view = ui.dataset.view = next
    play('tap')
    if (next === 'easy') quiet()
    else say(MAP_LINES[next])
  }

  function choose(id: BodyId): void {
    if (trip || view !== 'easy') return
    if (choice.isOpen) choice.close()
    if (!isPlace(id)) {
      play('tap')
      if (id === 'sun' && save.earned.includes(SUN_SHIELD)) return say(PART_INFO.sunShield.about)
      return say(id === 'earth' || id === 'sun' ? MAP_LINES[id] : MAP_LINES.mystery)
    }
    if (canVisit(id)) {
      play('tap')
      return save.visited.includes(id) ? offerVisit(id) : go({ name: 'hangar', target: id })
    }
    play('thunk')
    if (id !== 'moon') say(LOCKED_LINES[id])
  }

  /** He has been there before, so he does not have to fly again. */
  function offerVisit(id: PlaceId): void {
    choice.open(
      places[id].name,
      el('button', { class: 'big go', onclick: () => go({ name: 'place', id }) }, 'Visit'),
      el('button', { class: 'big go', onclick: () => go({ name: 'hangar', target: id }) }, 'Build a rocket'),
    )
    say(MAP_LINES.visited)
  }

  function startTrip(to: PlaceId): void {
    const a = find(startFor(places[to]))
    const b = find(to)
    const path = flightPath(a.easy, a.easySize, b.easy, b.easySize)
    trip = new Trip(scene, save.design, path, puffs)
    ui.classList.add('flying', 'can-skip')
  }

  function sayWhereNext(): void {
    const next = goal ? NEXT_LINES[goal] : PART_INFO.fuelStop.about
    const detour = sideTrip()
    const suggest = (line: Line) => !choice.isOpen && say(line)
    later(500, () => suggest(next))
    // Let the first line finish.
    if (detour) later(2500 + next.text.length * 75, () => suggest(NEXT_LINES[detour]))
  }

  function arrive(): void {
    if (!travelTo || arrived) return
    arrived = true
    remember(save.visited, travelTo)
    play('sparkle')
    go({ name: 'place', id: travelTo })
  }

  if (travelTo) startTrip(travelTo)
  else sayWhereNext()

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
  let lift = 0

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
    // On a tall screen the travel times cover the lower half, so the real map moves up.
    lift = MathUtils.damp(lift, view === 'real' && camera.aspect < 1 ? 0.15 : 0, 3, dt)
    camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lift, innerWidth, innerHeight)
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
      belt.update(realness, dt)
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

function makePin(body: Body, onclick: () => void): HTMLButtonElement {
  const locked = isPlace(body.id) && !canVisit(body.id)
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
