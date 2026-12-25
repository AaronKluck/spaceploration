import { Group, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { places, type Fact, type PlaceId } from '../content/places'
import { factLine, placeLines } from '../content/script'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { hush, quiet, say, speak } from '../narration/narrator'
import { remember, save } from '../save/save'
import { planet } from '../world/planets'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { onSurface } from '../world/worlds'

/** Close to a world: spin it, tap the spots, then land. */
export function placeScreen(id: PlaceId): Screen {
  const place = places[id]
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(34, 1, 0.1, 200)
  light(scene, 6)
  const { ball } = planet(id)
  const globe = new Group()
  globe.add(ball)
  globe.scale.setScalar(2.2)
  scene.add(globe)

  let yaw = MathUtils.degToRad(-90 - place.face)
  let pitch = 0.1
  let yawSpeed = 0
  let aim: { yaw: number; pitch: number } | null = null
  let open: Fact | null = null

  // ---------- Spots ----------

  const spots = place.facts.map((fact) => {
    const pin = el('button', { class: 'spot', label: fact.title, onclick: () => show(fact) }, el('span', { class: 'plus' }))
    pin.classList.toggle('found', save.found.includes(fact.id))
    return { fact, pin, at: onSurface(id, fact.lat, fact.lon).multiplyScalar(1.06) }
  })
  const progress = el('p', { class: 'progress' })

  function count(): void {
    const found = place.facts.filter((f) => save.found.includes(f.id)).length
    progress.textContent = found === place.facts.length ? 'You found them all!' : `${found} of ${place.facts.length} found`
  }

  const card = el('section', { class: 'panel card' })
  card.hidden = true

  function show(fact: Fact): void {
    open = fact
    const wasNew = !save.found.includes(fact.id)
    play(wasNew ? 'sparkle' : 'tap')
    remember(save.found, fact.id)
    spots.find((s) => s.fact === fact)!.pin.classList.add('found')
    count()
    const turn = MathUtils.degToRad(-90 - fact.lon)
    // Take the short way round.
    const near = yaw + MathUtils.euclideanModulo(turn - yaw + Math.PI, Math.PI * 2) - Math.PI
    aim = { yaw: near, pitch: MathUtils.clamp(MathUtils.degToRad(fact.lat), -1, 1) }
    card.replaceChildren(
      el('header', {}, el('h2', {}, fact.title), el('button', { class: 'close', label: 'Close', onclick: hide }, icon('close'))),
      el(
        'p',
        { class: 'badge', 'data-level': fact.level },
        el('span', { class: 'icon' }, TRUTH[fact.level].icon),
        TRUTH[fact.level].label,
      ),
      el('p', {}, fact.text),
      el('button', { class: 'go', onclick: () => speak(factLine(fact)) }, 'Say it again'),
    )
    card.hidden = false
    quiet()
    speak(factLine(fact))
  }

  function hide(): void {
    open = null
    card.hidden = true
    hush()
  }

  const canDig = save.landed.includes(id) && save.earned.includes(place.dig.reward)
  const ui = el(
    'div',
    { class: 'screen place' },
    el('div', { class: 'pins' }, ...spots.map((s) => s.pin)),
    el('button', { class: 'round top-left', label: 'Back to the map', onclick: () => go({ name: 'map' }) }, icon('back')),
    el('div', { class: 'heading' }, el('h1', {}, place.name), progress),
    card,
    el(
      'div',
      { class: 'corner' },
      canDig && el('button', { onclick: () => go({ name: 'dig', id }) }, 'Dig again'),
      el('button', { class: 'big go', onclick: () => go({ name: 'land', id }) }, save.landed.includes(id) ? 'Land again' : 'Land!'),
    ),
  )
  count()
  later(500, () => open || say(placeLines(id).welcome))

  const p = new Vector3()
  const out = new Vector3()
  let room = 0

  return {
    scene,
    camera,
    ui,
    drag(dx, dy) {
      aim = null
      yaw += dx * 0.006
      pitch = MathUtils.clamp(pitch + dy * 0.006, -1.2, 1.2)
      yawSpeed = dx * 0.25
    },
    update(dt) {
      if (aim) {
        yaw = MathUtils.damp(yaw, aim.yaw, 4, dt)
        pitch = MathUtils.damp(pitch, aim.pitch, 4, dt)
      } else {
        yawSpeed = MathUtils.damp(yawSpeed, open ? 0 : 0.06, 2.5, dt)
        yaw += yawSpeed * dt
      }
      globe.rotation.set(pitch, yaw, 0)
      const wide = camera.aspect > 1
      const distance = Math.max(9.6, 5.6 / (2 * Math.tan(MathUtils.degToRad(17)) * camera.aspect))
      camera.position.set(0, 0, distance)
      camera.lookAt(0, 0, 0)
      room = MathUtils.damp(room, open ? 1 : 0, 5, dt)
      camera.setViewOffset(
        innerWidth,
        innerHeight,
        wide ? innerWidth * 0.12 * room : 0,
        wide ? 0 : innerHeight * 0.17 * room,
        innerWidth,
        innerHeight,
      )
      scene.updateMatrixWorld()
      camera.updateMatrixWorld()
      for (const s of spots) {
        p.copy(s.at).applyMatrix4(globe.matrixWorld)
        out.copy(p).normalize()
        const facing = out.dot(camera.position.clone().sub(p).normalize())
        p.project(camera)
        s.pin.classList.toggle('gone', facing < 0.12)
        s.pin.classList.toggle('open', s.fact === open)
        s.pin.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px, ${((1 - p.y) / 2) * innerHeight}px)`
      }
    },
    dispose() {
      quiet()
      hush()
    },
  }
}
