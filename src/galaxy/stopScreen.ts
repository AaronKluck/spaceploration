import { Group, MathUtils, Mesh, MeshBasicMaterial, Object3D, PerspectiveCamera, TorusGeometry, Vector3 } from 'three'
import { seenAllLine, SHIP_LINES, welcomeLine } from '../content/galaxyLines'
import { stops, type StarFact, type Stop, type StopId, type Thing } from '../content/stops'
import { el, icon } from '../core/dom'
import { calm, later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { hush, quiet, say, speak, speakingTime } from '../narration/narrator'
import { Card } from '../places/card'
import { loadPhotos } from '../places/print'
import { remember, save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import './galaxy.css'
import { distanceFor, Pins } from './pins'
import { thingModel } from './star'

/** How much of a circle around a star we see: 1 is from above, and 0 is from the side. */
const TIPPED = 0.42
const FLARE = ['#fff3c4', '#ffc24a', '#ff6a2a']

interface Shown {
  thing: Thing
  model: Object3D
  spot: HTMLButtonElement
}

/** What is really there, and what people know about it. Only the ship is made up here, and it never tells a fact. */
export function stopScreen(id: StopId): Screen {
  const stop: Stop = stops[id]
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 8)
  const facts = stop.things.flatMap((thing) => thing.facts)
  loadPhotos(facts)
  save.shipAt = id
  remember(save.stops, id)

  const pins = new Pins()
  const shown: Shown[] = stop.things.map((thing) => {
    const model = thingModel(thing.look)
    model.scale.setScalar(thing.size)
    model.userData.thing = thing.id
    scene.add(model)
    const spot = el('button', { class: 'spot', label: thing.name, onclick: () => look(thing) }, el('span', { class: 'plus' }))
    pins.add(model, thing.size, spot)
    return { thing, model, spot }
  })
  const find = (which: string): Shown => shown.find(({ thing }) => thing.id === which)!
  const orbits = shown.flatMap(({ thing: { around } }) => (around ? [{ ring: orbitRing(around.far), star: find(around.id).model }] : []))
  orbits.forEach(({ ring }) => scene.add(ring))

  const card = new Card(() => {
    at = undefined
    markSpots()
    quiet()
    hush()
    if (!isDone() || toldAll) return
    toldAll = true
    play('sparkle')
    say(seenAllLine(stop))
  })
  const count = el('p', { class: 'progress' })
  const next = el('button', { class: 'big', onclick: () => go({ name: 'stars' }) }, 'Where next?')
  const imagine = el('button', { class: 'big imagine', onclick: () => go({ name: 'imagined', id }) }, 'Let’s imagine!')
  const ui = el(
    'div',
    { class: 'screen stop' },
    pins.root,
    el('button', { class: 'round top-left', label: 'Back to the stars', onclick: () => go({ name: 'stars' }) }, icon('back')),
    el('div', { class: 'heading' }, el('h1', {}, stop.name), count, el('p', { class: 'not-real-size' }, 'Not the real sizes')),
    el('div', { class: 'corner' }, next, imagine),
    card.root,
  )

  /** What he is looking at up close. */
  let at: Shown | undefined
  const hasSeen = (fact: StarFact): boolean => save.found.includes(fact.id)
  const isDone = (): boolean => facts.every(hasSeen)
  let toldAll = isDone()

  function look(thing: Thing): void {
    at = find(thing.id)
    tell(thing, 0)
  }

  /** One fact at a time. After the last one, he closes the card or taps something else. */
  function tell(thing: Thing, i: number): void {
    const fact = thing.facts[i]
    remember(save.found, fact.id)
    play('ping')
    card.openFact(fact, i + 1 < thing.facts.length && el('button', { class: 'go', onclick: () => tell(thing, i + 1) }, 'Tell me more!'))
    // The words are on the card already.
    quiet()
    speak(fact)
    if (fact.flare) flareUp(find(thing.id))
    markSpots()
  }

  const puffs = new Puffs(110)
  scene.add(puffs.mesh)

  /** Hot gas shoots off to one side, and everything is over in seconds, as with the real ones. */
  function flareUp({ thing, model }: Shown): void {
    play('boom')
    const way = new Vector3()
    for (let i = 0; i < 100; i++) {
      way.set(-0.75, 0.65, 0.5).normalize().add(new Vector3().randomDirection().multiplyScalar(0.55)).normalize()
      const from = model.position.clone().addScaledVector(way, thing.size * 0.95)
      puffs.add(from, way.multiplyScalar(0.3 + Math.random() * 1.1), thing.size * (0.25 + Math.random() * 0.5), 0.8 + Math.random() * 1.8, FLARE[i % FLARE.length])
    }
  }

  function markSpots(): void {
    for (const { thing, spot } of shown) {
      spot.classList.toggle('found', thing.facts.every(hasSeen))
      spot.classList.toggle('open', at?.thing === thing)
    }
    count.textContent = `${facts.filter(hasSeen).length} of ${facts.length} real things`
    // First what is real, and then what could be.
    imagine.hidden = !isDone()
    ui.classList.toggle('reading', !!at)
  }
  markSpots()

  later(500, () => {
    if (at) return
    say(SHIP_LINES.there)
    later(speakingTime(SHIP_LINES.there.text), () => at || say(welcomeLine(stop)))
  })

  // ---------- Every frame ----------

  const angles = new Map(shown.map(({ thing }, i) => [thing.id, 0.6 + i * 1.9]))

  function placeThings(dt: number, isTall: boolean): void {
    for (const one of shown) {
      const { thing, model } = one
      const [x, y] = isTall ? thing.at.tall : thing.at.wide
      if (!thing.around) model.position.set(x, y, 0)
      else {
        // It waits while he looks at it.
        const angle = angles.get(thing.id)! + (one === at || calm.matches ? 0 : (dt / thing.around.seconds) * Math.PI * 2)
        angles.set(thing.id, angle)
        const { far } = thing.around
        model.position.set(Math.cos(angle) * far, -Math.sin(angle) * far * TIPPED, Math.sin(angle) * far * 0.9).add(find(thing.around.id).model.position)
      }
      model.rotation.y += dt * 0.12
    }
    for (const { ring, star } of orbits) ring.position.copy(star.position)
  }

  const target = new Vector3()
  const want = new Vector3()
  let distance = 0

  function moveCamera(dt: number, isTall: boolean): void {
    const all = isTall ? distanceFor(camera, 5.6, 13.2) : distanceFor(camera, 14.6, innerHeight < 480 ? 8.6 : 8.2)
    let goal = all
    want.set(0, 0, 0)
    if (at) {
      goal = Math.max(5, Math.min(all, distanceFor(camera, at.thing.size * 5, at.thing.size * 5)))
      want.copy(at.model.position)
      // The card is on the right, or at the bottom of a tall screen.
      const seen = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * goal
      if (isTall) want.y -= seen * 0.22
      else want.x += seen * camera.aspect * 0.17
    }
    const k = distance && !calm.matches ? 1 - Math.exp(-3 * dt) : 1
    distance = distance ? MathUtils.lerp(distance, goal, k) : goal
    target.lerp(want, k)
    camera.position.set(target.x, target.y, target.z + distance)
  }

  return {
    scene,
    camera,
    ui,
    tap(ray) {
      let node: Object3D | null = ray.intersectObjects(shown.map(({ model }) => model), true)[0]?.object ?? null
      while (node && !node.userData.thing) node = node.parent
      if (node) look(find(node.userData.thing as string).thing)
    },
    update(dt) {
      const isTall = camera.aspect < 1
      placeThings(dt, isTall)
      puffs.update(dt)
      moveCamera(dt, isTall)
      camera.updateMatrixWorld()
      pins.update(camera)
    },
    dispose: quiet,
  }
}

function orbitRing(far: number): Object3D {
  const ring = new Mesh(new TorusGeometry(far, 0.012, 6, 96), new MeshBasicMaterial({ color: '#8f86c9', transparent: true, opacity: 0.7 }))
  ring.rotation.x = -Math.atan2(0.9, TIPPED)
  ring.scale.y = Math.hypot(0.9, TIPPED)
  // Taps go through it.
  ring.raycast = () => undefined
  return new Group().add(ring)
}
