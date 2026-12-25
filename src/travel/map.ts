import { MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { ALMOST_LINES, CLOSE_LINES, LOCKED_LINES, MAP_LINES, NEXT_LINES, PART_INFO } from '../content/lines'
import { FUEL_STOP } from '../content/place'
import { clusterOf, isMoon, membersOf, places, type Cluster, type PlaceId, type RocketGoal, type Sight } from '../content/places'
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
import { canVisit, finished, isPlace, missing, nextPlaces, startFor } from './goals'
import { RealScale } from './realScale'
import { sunShield } from './sunShield'
import { flightPath, Trip } from './trip'

type View = 'easy' | 'close' | 'real' | 'zoomed'

interface Shot {
  look: Vector3
  from: Vector3
  distance: number
  /** How much must fit across the screen. */
  width: number
}

const MORPH_SECONDS = 3.2
const TRIP_DISTANCE = 9
const CLOSE_FROM = new Vector3(0, 0.1, 1)
const SHOTS: Record<Exclude<View, 'close'>, Shot> = {
  easy: { look: new Vector3(0.3, 0.2, 0), from: new Vector3(0, 0.1, 1), distance: 15.5, width: 18.3 },
  real: { look: new Vector3(3.4, -0.6, -3), from: new Vector3(0, 0.62, 1), distance: 40, width: 28 },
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
  // https://science.nasa.gov/mission/juno/
  ['Jupiter', '5 years'],
  ['Mercury', 'More than 6 years'],
  ['The next star', 'More than 70,000 years!'],
]

/** The planet, or the asteroid belt, that a world is hidden behind on the easy map. */
const hiddenIn = (id: BodyId): Cluster | undefined => (isPlace(id) ? clusterOf(id) : undefined)

/** A whole cluster is locked until he can go to one of its worlds. */
const isLocked = (id: BodyId): boolean => (id === 'belt' ? !membersOf(id).some(canVisit) : isPlace(id) && !canVisit(id))

/** What he needs for a place he cannot reach yet. If he has part of it, only the rest. */
function lockedLine(id: keyof typeof LOCKED_LINES): Line {
  const [part, ...others] = missing(id)
  return (!others.length && ALMOST_LINES[part]) || LOCKED_LINES[id]
}

/** Pick where to go, or see how big space really is. */
export function map(travelTo?: PlaceId, around?: Cluster): Screen {
  const { scene, sky } = sceneIn('space', 200)
  const camera = new PerspectiveCamera(38, 1, 0.1, 500)
  light(scene, 14).castShadow = false
  const extras = new RealScale()
  const puffs = new Puffs(90)
  const belt = new Belt()
  scene.add(extras.group, belt.rocks, puffs.mesh)

  const next = nextPlaces()
  // A tall screen has room above and below, so spread the worlds out that way.
  const spread = new Vector3(1, innerHeight > innerWidth ? 3.3 : 1, 1)
  const bodies = BODIES.map((body) => {
    const { group, ball } = bodyModel(body.id)
    group.userData.body = body.id
    ball.rotation.y = body.turn
    scene.add(group)
    const pin = makePin(body, () => choose(body.id))
    // The belt is only seen up close, where there is enough room already.
    const easy = hiddenIn(body.id) === 'belt' ? body.easy : body.easy.clone().multiply(spread)
    return { ...body, easy, group, ball, pin }
  })
  const find = (id: BodyId) => bodies.find((b) => b.id === id)!
  if (save.earned.includes(FUEL_STOP)) find('ceres').ball.add(fuelStop())
  if (finished('venus')) find('venus').ball.add(cloudBalloon())
  if (finished('mercury')) find('mercury').group.add(sunShield())

  /** What he is looking at up close: a planet with its moons, or the asteroid belt. */
  let cluster = travelTo ? (places[travelTo] as Sight).moonOf : around
  let view: View = cluster ? 'close' : 'easy'
  let morph = 0
  let trip: Trip | null = null
  let arrived = false
  /** Once he taps a world, the map stops telling him where to go. */
  let tapped = false
  const choice = new Card(() => {
    quiet()
    hush()
  })

  const ui = el(
    'div',
    { class: 'screen map', 'data-view': view },
    el('div', { class: 'pins' }, ...bodies.map((b) => b.pin)),
    timesPanel(),
    el('button', { class: 'round top-left', label: 'Back', onclick: back }, icon('back')),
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
    else say(next === 'close' ? closeLine() : MAP_LINES[next])
  }

  function lookCloser(at: Cluster): void {
    cluster = at
    setView('close')
  }

  function back(): void {
    if (view === 'close' && !trip) setView('easy')
    else go({ name: 'title' })
  }

  function choose(id: BodyId): void {
    if (trip || view === 'real' || view === 'zoomed') return
    tapped = true
    if (choice.isOpen) choice.close()
    if (id === 'belt') {
      if (!isLocked(id)) return lookCloser(id)
      play('thunk')
      return say(LOCKED_LINES.vesta)
    }
    if (!isPlace(id)) {
      play('tap')
      if (id === 'sun' && save.earned.includes('sunShield')) return say(MAP_LINES.parker)
      return say(id === 'earth' || id === 'sun' ? MAP_LINES[id] : MAP_LINES.mystery)
    }
    if (view === 'easy' && save.visited.includes(id) && membersOf(id).length) return lookCloser(id)
    if (canVisit(id)) {
      play('tap')
      return setOff(id)
    }
    play('thunk')
    if (id !== 'moon') say(lockedLine(id))
  }

  /** Moons are a short hop from their planet, so they do not need a new rocket. */
  function setOff(id: PlaceId): void {
    const visited = save.visited.includes(id)
    if (isMoon(id)) go(visited ? { name: 'place', id } : { name: 'map', travelTo: id })
    else if (visited) offerVisit(id)
    else go({ name: 'hangar', target: id })
  }

  /** He has been there before, so he does not have to fly again. */
  function offerVisit(id: RocketGoal): void {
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

  function closeLine(): Line {
    const goal = next.find((id) => clusterOf(id) === cluster)
    return (goal && CLOSE_LINES[goal]) ?? (cluster === 'belt' ? MAP_LINES.belt : MAP_LINES.moons)
  }

  function whereNext(): Line[] {
    if (view === 'close') return [closeLine()]
    return next.length ? next.flatMap((id) => NEXT_LINES[id] ?? []) : [PART_INFO.slingshot.about]
  }

  function sayWhereNext(): void {
    const lines = whereNext()
    let wait = 500
    for (const line of lines) {
      later(wait, () => !tapped && say(line))
      // Let each line finish.
      wait += 2000 + line.text.length * 75
    }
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

  /** Both ends of a trip must be there, even if they are usually hidden. */
  const ends: BodyId[] = travelTo ? [travelTo, startFor(places[travelTo])] : []

  function isShown(id: BodyId): boolean {
    const home = hiddenIn(id)
    if (view === 'close') return id !== 'belt' && (id === cluster || home === cluster)
    if (ends.includes(id)) return true
    if (id === 'belt') return view === 'easy' && !ends.some((end) => hiddenIn(end) === id)
    // The real map has room for the asteroids, but moons are too close to their planets.
    return !home || (home === 'belt' && view !== 'easy')
  }

  /** The way to the next place starts at its planet, or at the belt. */
  const isNext = (id: BodyId): boolean => next.some((goal) => goal === id || (view === 'easy' && clusterOf(goal) === id))

  function placeBodies(dt: number, realness: number): void {
    for (const b of bodies) {
      b.group.visible = isShown(b.id)
      b.pin.classList.toggle('hint', isNext(b.id))
      b.group.position.lerpVectors(b.easy, b.real, realness)
      b.group.scale.setScalar(powerLerp(b.easySize, b.realSize, realness))
      b.ball.rotation.y += b.spin * dt
    }
  }

  const beltMiddle = find('vesta').easy.clone().lerp(find('ceres').easy, 0.5)

  function shotNow(): Shot {
    if (view !== 'close') return SHOTS[view]
    if (cluster === 'belt') return { look: beltMiddle, from: CLOSE_FROM, distance: 7.5, width: 4.4 }
    return { look: find(cluster!).easy, from: CLOSE_FROM, distance: 10.5, width: 8.8 }
  }

  const look = shotNow().look.clone()
  const from = shotNow().from.clone()
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
  let distance = shotNow().distance
  let lift = 0

  function moveCamera(dt: number): void {
    const shot = shotNow()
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
      // A mystery world at the very edge needs no name.
      const edge = b.secret ? -30 : 40
      const offScreen = spot.z > 1 || x < -40 || x > innerWidth + edge || y < -40 || y > innerHeight + 40
      b.pin.classList.toggle('gone', !b.group.visible || offScreen || (b.id === 'sun' && !isReal) || (b.secret && realness > 0.2))
      b.pin.classList.toggle('tiny', isReal)
      // The Moon shares a spot with Earth there, so one label goes up, and the other one down.
      b.pin.classList.toggle('above', isReal && b.id === 'moon')
      b.pin.style.transform = `translate(${x}px, ${y}px)`
      b.pin.style.setProperty('--r', `${Math.max(radius, 9)}px`)
      b.pin.style.setProperty('--nudge', `${intoView(x, b.pin.lastElementChild as HTMLElement)}px`)
    }
  }

  return {
    scene,
    camera,
    ui,
    tap(ray) {
      let node: Object3D | null = ray.intersectObjects(bodies.map((b) => b.group).filter((g) => g.visible), true)[0]?.object ?? null
      while (node && !node.userData.body) node = node.parent
      if (node) choose(node.userData.body as BodyId)
    },
    update(dt) {
      const change = calm.matches ? 1 : dt / MORPH_SECONDS
      morph = MathUtils.clamp(morph + (view === 'real' || view === 'zoomed' ? change : -change), 0, 1)
      const realness = MathUtils.smootherstep(morph, 0, 1)
      placeBodies(dt, realness)
      trip?.update(dt)
      if (trip?.done) arrive()
      moveCamera(dt)
      belt.update(realness, dt)
      if (view === 'close' && cluster !== 'belt') belt.rocks.visible = false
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

/** How far to move a name sideways so that none of it is cut off. */
function intoView(x: number, name: HTMLElement): number {
  const room = name.offsetWidth / 2 + 6
  return MathUtils.clamp(x, room, innerWidth - room) - x
}

/** Blends by powers, so shrinking from huge to tiny feels even the whole way. */
const powerLerp = (a: number, b: number, t: number): number => Math.exp(MathUtils.lerp(Math.log(a), Math.log(b), t))

function makePin(body: Body, onclick: () => void): HTMLButtonElement {
  const locked = isLocked(body.id)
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
