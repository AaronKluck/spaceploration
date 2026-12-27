import { Group, MathUtils, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { ALMOST_LINES, BACK_LINES, CLOSE_LINES, LOCKED_LINES, MAP_LINES, MOON_LINES, NEXT_LINES, STAR_MAP_LINES } from '../content/lines'
import { BIG_DISH, DRAGONFLY, FUEL_STOP, MELT_PROBE } from '../content/place'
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
import { BODIES, bodyModel, EARTH_REAL, isQuick, MOON_DISTANCE, type Body, type BodyId } from './bodies'
import { cloudBalloon } from './cloudBalloon'
import { giantDish } from './farRobots'
import { fuelStop } from './fuelStop'
import { dragonfly } from './dragonfly'
import { canVisit, finished, isPlace, missing, nextPlaces, startFor } from './goals'
import { meltProbe } from './meltProbe'
import { hasWarp } from '../galaxy/unlock'
import { hasEnough, hearsRuins, piecesFound, seeksCrossing } from './pieces'
import { progressOn } from './progress'
import { RealMap } from './realMap'
import { RealScale } from './realScale'
import { STAR_MAP_SEEN } from './starMap'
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
interface CloseUp {
  distance: number
  width: number
  /** On a wide screen, how much farther out its moons go to the sides. */
  wide?: number
}
/** Saturn's five moons need more room. Uranus and its moons are smaller on the easy map, so the camera goes closer. */
const CLOSE_UPS: Partial<Record<Cluster, CloseUp>> = {
  saturn: { distance: 13, width: 9.4 },
  uranus: { distance: 7.35, width: 6.16, wide: 1.35 },
}
const closeUp = (cluster: Cluster): CloseUp => CLOSE_UPS[cluster] ?? { distance: 10.5, width: 8.8 }
const SHOTS: Record<Exclude<View, 'close'>, Shot> = {
  easy: { look: new Vector3(2.2, 0.2, 0), from: new Vector3(0, 0.1, 1), distance: 16.8, width: 23 },
  /** Looks straight along the map. How far out is up to him. */
  real: { look: new Vector3(0, 0, 0), from: new Vector3(0, 0.62, 1), distance: 40, width: 24 },
  zoomed: {
    look: EARTH_REAL.clone().setX(EARTH_REAL.x + MOON_DISTANCE / 2),
    from: new Vector3(0, 0.12, 1),
    distance: 0.052,
    width: 0.027,
  },
}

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
  // A tall screen has room above and below, so spread the worlds out that way. A phone held sideways has none to spare.
  const isTall = innerHeight > innerWidth
  const spread = new Vector3(1, isTall ? 3.3 : innerHeight < 480 ? 0.8 : 1, 1)
  /** Moons stay closer to their planet than that, or up close they would be off the screen. */
  const easyPlace = ({ id, easy }: Body): Vector3 => {
    // The belt is only seen up close, where there is enough room already.
    const around = hiddenIn(id)
    if (around === 'belt') return easy.clone()
    const home = BODIES.find((b) => b.id === around)
    if (!home) return easy.clone().multiply(spread)
    const away = easy.clone().sub(home.easy)
    const room = isTall ? new Vector3(1, 2.4, 1) : new Vector3(closeUp(around!).wide ?? 1, 1, 1)
    return home.easy.clone().multiply(spread).add(away.multiply(room))
  }
  const bodies = BODIES.map((body) => {
    const group = new Group()
    group.userData.body = body.id
    scene.add(group)
    const pin = makePin(body, () => choose(body.id))
    return { ...body, easy: easyPlace(body), group, ball: undefined as Object3D | undefined, pin }
  })
  const find = (id: BodyId) => bodies.find((b) => b.id === id)!
  const hasDish = save.earned.includes(BIG_DISH)

  /**
   * Making a world takes a while, so each one is made when it is first shown, and only one at a time.
   * All of them together kept a phone busy for so long that the screen stayed empty.
   */
  function makeBodies(): void {
    const missing = bodies.filter((b) => !b.ball && isShown(b.id))
    const quick = missing.filter((b) => isQuick(b.id))
    for (const b of quick.length ? quick : missing.slice(0, 1)) {
      const { group, ball } = dressedModel(b.id)
      ball.rotation.y = b.turn
      b.group.add(group)
      b.ball = ball
    }
  }

  /** What he is looking at up close: a planet with its moons, or the asteroid belt. */
  let cluster = travelTo ? (places[travelTo] as Sight).moonOf : around
  let view: View = cluster ? 'close' : 'easy'
  let morph = 0
  let trip: Trip | null = null
  let arrived = false
  /** Once he taps a world, the map stops telling him where to go. */
  let tapped = false
  const realMap = new RealMap()
  let toldEnd = false
  const choice = new Card(() => {
    quiet()
    hush()
  })

  const ui = el(
    'div',
    { class: 'screen map', 'data-view': view },
    el('div', { class: 'pins' }, ...bodies.map((b) => b.pin)),
    realMap.ui,
    el('p', { class: 'badge real-truth only-real', 'data-level': 'known' }, el('span', { class: 'icon' }, TRUTH.known.icon), 'How long it took to fly there'),
    el('button', { class: 'round top-left', label: 'Back', onclick: back }, icon('back')),
    el(
      'div',
      { class: 'views' },
      hasWarp() && el('button', { class: 'only-easy go', onclick: () => go({ name: 'stars', fromHome: true }) }, 'To the stars!'),
      piecesFound() > 0 && starMapButton(),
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
    tapped = true
    if (next === 'real') realMap.open()
    view = ui.dataset.view = next
    play('tap')
    if (next === 'easy') quiet()
    else say(next === 'close' ? closeLine() : next === 'real' && hasDish ? MAP_LINES.robots : MAP_LINES[next])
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
      if (id === 'ruins') return say(STAR_MAP_LINES.ruins)
      if (id === 'earth' && hasDish) return say(MAP_LINES.dish)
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
    // Up close to a planet with a prize to win, he goes right back to it.
    if (id === cluster && !finished(id)) go({ name: 'place', id })
    else if (isMoon(id)) go(visited ? { name: 'place', id } : { name: 'map', travelTo: id })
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
    const goal = next.find((id) => id === cluster || clusterOf(id) === cluster)
    const usual = cluster === 'belt' || !cluster ? undefined : MOON_LINES[cluster]
    return (goal && CLOSE_LINES[goal]) ?? usual ?? MAP_LINES.belt
  }

  function whereNext(): Line[] {
    if (view === 'close') return [closeLine()]
    if (seeksCrossing()) return [STAR_MAP_LINES.go]
    if (next.length) return next.flatMap((id) => goalLine(id) ?? [])
    if (!hasEnough()) return [STAR_MAP_LINES.hunt]
    return [hearsRuins() ? STAR_MAP_LINES.ruins : hasDish ? MAP_LINES.dish : MAP_LINES.allDone]
  }

  function goalLine(id: PlaceId): Line | undefined {
    return (save.visited.includes(id) && BACK_LINES[id]) || NEXT_LINES[id]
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
    if (id === 'ruins') return view === 'easy' && !trip && hearsRuins()
    if (view === 'close') return id !== 'belt' && (id === cluster || home === cluster)
    if (ends.includes(id)) return true
    if (id === 'belt') return view === 'easy' && !ends.some((end) => hiddenIn(end) === id)
    // Nothing is big enough to see on the real map, so it has names of its own.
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
      if (b.ball) b.ball.rotation.y += b.spin * dt
    }
  }

  const beltMiddle = find('vesta').easy.clone().lerp(find('ceres').easy, 0.5)

  /** A low screen starts closer, or the worlds near the Sun would be squeezed together. */
  const realShot = (): Shot => ({ ...SHOTS.real, look: new Vector3(realMap.x, 0, 0), distance: innerHeight < 480 ? 24 : SHOTS.real.distance })

  function shotNow(): Shot {
    if (view === 'real') return realShot()
    if (view !== 'close') return SHOTS[view]
    if (cluster === 'belt') return { look: beltMiddle, from: CLOSE_FROM, distance: 7.5, width: 4.4 }
    const { distance, width } = closeUp(cluster!)
    return { look: find(cluster!).easy, from: CLOSE_FROM, distance, width }
  }

  const look = shotNow().look.clone()
  const from = shotNow().from.clone()
  const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
  let distance = shotNow().distance

  function moveCamera(dt: number): void {
    const shot = shotNow()
    const want = trip ? TRIP_DISTANCE : Math.max(shot.distance, shot.width / (2 * half * camera.aspect))
    const hurry = calm.matches ? 99 : 1
    const k = 1 - Math.exp(-(view === 'zoomed' ? 3.4 : 2.4) * hurry * dt)
    look.lerp(trip ? trip.rocket.position : shot.look, k)
    // Once he is there, the map follows his finger right away.
    if (view === 'real' && morph === 1) look.x = MathUtils.damp(look.x, shot.look.x, 14, dt)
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

  /** The real map has its own names. */
  function placeNames(dt: number, isReal: boolean): void {
    realMap.ui.hidden = !isReal
    if (!isReal) return
    const { distance: far, width } = realShot()
    realMap.update(dt, Math.max(width, far * 2 * half * camera.aspect))
    realMap.place(camera, distance < 1, dt)
    if (view !== 'real' || !realMap.atEnd || toldEnd) return
    toldEnd = true
    say(hasDish ? MAP_LINES.farther : MAP_LINES.nextStar)
  }

  function placePins(isReal: boolean): void {
    for (const b of bodies) {
      const away = b.group.position.distanceTo(camera.position)
      const radius = ((b.group.scale.x / (away * half)) * innerHeight) / 2
      spot.copy(b.group.position).project(camera)
      const x = ((spot.x + 1) / 2) * innerWidth
      const y = ((1 - spot.y) / 2) * innerHeight
      const offScreen = spot.z > 1 || x < -40 || x > innerWidth + 40 || y < -40 || y > innerHeight + 40
      b.pin.classList.toggle('gone', !b.group.visible || isReal || offScreen || b.id === 'sun')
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
    get drag() {
      return view === 'real' ? (dx: number) => realMap.slide(dx) : undefined
    },
    drop: () => realMap.letGo(),
    scroll: (by) => view === 'real' && realMap.slide(-by),
    update(dt) {
      const change = calm.matches ? 1 : dt / MORPH_SECONDS
      morph = MathUtils.clamp(morph + (view === 'real' || view === 'zoomed' ? change : -change), 0, 1)
      const realness = MathUtils.smootherstep(morph, 0, 1)
      makeBodies()
      placeBodies(dt, realness)
      trip?.update(dt)
      if (trip?.done) arrive()
      moveCamera(dt)
      belt.update(realness, dt)
      if (view === 'close' && cluster !== 'belt') belt.rocks.visible = false
      extras.show(realness, MathUtils.smoothstep(-Math.log10(distance), 0.6, 1.2))
      puffs.update(dt)
      placePins(realness > 0.5)
      placeNames(dt, realness > 0.5)
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}

/** A world, with whatever he has built there. */
function dressedModel(id: BodyId): { group: Group; ball: Object3D } {
  const model = bodyModel(id)
  const { group, ball } = model
  // Tipped a bit toward him, or its rings would be just a thin line.
  if (id === 'saturn') group.rotation.x = 0.28
  if (id === 'ceres' && save.earned.includes(FUEL_STOP)) ball.add(fuelStop())
  if (id === 'europa' && save.earned.includes(MELT_PROBE)) group.add(meltProbe())
  if (id === 'titan' && save.earned.includes(DRAGONFLY)) group.add(dragonfly())
  if (id === 'venus' && finished('venus')) ball.add(cloudBalloon())
  if (id === 'earth' && save.earned.includes(BIG_DISH)) group.add(giantDish())
  if (id === 'mercury' && finished('mercury')) group.add(sunShield())
  return model
}

/** It stands out until he has opened it, and again when he can see where the lines cross. Never once he can warp. */
function starMapButton(): HTMLElement {
  const isNew = (!save.told.includes(STAR_MAP_SEEN) && !hasWarp()) || seeksCrossing()
  return el('button', { class: `star-map-button only-easy ${isNew ? 'hint' : ''}`, onclick: () => go({ name: 'starMap' }) }, icon('piece'), 'Star map')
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
    el('span', { class: 'name' }, el('span', { class: 'who' }, (locked || body.secret) && icon('lock'), body.secret ? '???' : body.name), progressOn(body.id)),
  )
}
