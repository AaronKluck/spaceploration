import { MathUtils, PerspectiveCamera, PointLight, Vector3 } from 'three'
import { ROOM_LINES } from '../content/lines'
import { ROOM_FACTS } from '../content/room'
import { el, icon } from '../core/dom'
import { calm, later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { hush, quiet, say, speak, speakingTime } from '../narration/narrator'
import { remember, save } from '../save/save'
import { hasAll, hasPiece, piecesFound } from '../travel/pieces'
import { hole, piece, stone } from '../travel/starMapModels'
import { SLOTS } from '../travel/starMapPlan'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { badge } from './badge'
import { Card } from './card'
import './secretRoom.css'
import { HOLE, MODEL_AT, MODEL_SIZE, oldEarth, room, wall } from './roomModels'

/** Remembered with the tips, once he has been inside. */
const ROOM_SEEN = 'secret-room'

/** A round door in the ruins. The star map is the key, and it needs every piece. Behind it is a very old model of Earth. */
export function secretRoom(): Screen {
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 9, new Vector3(-5, 7, 12)).castShadow = false
  const lamp = new PointLight('#ffd9a0', 0, 30, 1.2)
  lamp.position.set(0, 3.4, -4)
  const door = stone()
  for (const slot of SLOTS) door.add(hasPiece(slot.moon) ? piece(slot) : hole(slot))
  const { group: model, earth, dinosaurs } = oldEarth()
  const puffs = new Puffs(60)
  const inside = room().add(model)
  scene.add(wall(), door, inside, lamp, puffs.mesh)

  const card = new Card(hush)
  const title = el('h1', {}, 'Secret door')
  const count = el('p', {}, `${piecesFound()} of ${SLOTS.length} pieces`)
  const ui = el(
    'div',
    { class: 'screen star-map secret-room' },
    el('button', { class: 'round top-left', label: 'Back to the ruins', onclick: () => go({ name: 'place', id: 'ruins' }) }, icon('back')),
    el('div', { class: 'heading' }, title, count),
    card.root,
  )

  /** From 0, closed, to 1. He goes in as it opens. */
  let open = 0
  let isOpening = false
  let hasLooked = false
  inside.visible = false
  later(600, () => {
    if (!hasAll()) return say(ROOM_LINES.closed)
    if (save.told.includes(ROOM_SEEN)) return enter()
    say(ROOM_LINES.fits)
    later(speakingTime(ROOM_LINES.fits.text) - 700, enter)
  })

  function enter(): void {
    if (isOpening) return
    isOpening = inside.visible = true
    play('boom')
    puffs.burst(new Vector3(0, -HOLE, 0.6), 26, 3, 0.9, ['#b9aee8', '#8f7fd0'], 1.6)
    later(700, () => play('hum'))
    later(2600, () => {
      play('fanfare')
      say(ROOM_LINES.inside)
      remember(save.told, ROOM_SEEN)
      title.textContent = 'Secret room'
      count.remove()
    })
  }

  function tell(fact: (typeof ROOM_FACTS)[keyof typeof ROOM_FACTS]): void {
    play('sparkle')
    hasLooked = true
    card.open(fact.title, fact.level === 'known' && badge(fact.level), el('p', {}, fact.text))
    quiet()
    speak(fact)
  }

  let time = 0
  return {
    scene,
    camera,
    ui,
    tap(ray) {
      if (open > 0.9) {
        if (ray.intersectObjects(dinosaurs, false).length) return tell(ROOM_FACTS.dinosaurs)
        if (ray.intersectObject(earth, false).length) return tell(ROOM_FACTS.earth)
        return
      }
      if (isOpening || !ray.intersectObject(door, true).length) return
      if (hasAll()) return enter()
      play('thunk')
      door.userData.shake = 0.4
      say(ROOM_LINES.closed)
    },
    update(dt) {
      time += dt
      puffs.update(dt)
      if (isOpening) open = Math.min(1, open + dt / 2.8)
      const t = open * open * (3 - 2 * open)
      // It rolls away like a wheel.
      const rolled = Math.min(1, t * 1.25) * (HOLE * 2 + 1.5)
      const shake = (door.userData.shake = Math.max(0, ((door.userData.shake as number) ?? 0) - dt))
      door.position.set(rolled, 0, -0.5 - Math.min(1, t * 6) * 0.95)
      door.rotation.z = -rolled / HOLE + Math.sin(shake * 60) * shake * 0.05
      lamp.intensity = t * 45
      // He can see that something is there to tap.
      const nudge = hasLooked || calm.matches ? 1 : 1 + 0.02 * Math.max(0, Math.sin(time * 3))
      model.scale.setScalar(nudge)
      // The land stays in sight.
      earth.rotation.y = -Math.PI / 2 + (calm.matches ? 0 : Math.sin(time * 0.35) * 0.7)
      look(t)
    },
    dispose() {
      quiet()
      hush()
    },
  }

  /** The whole door at first, and the whole model at the end. */
  function look(t: number): void {
    const tall = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2))
    const isLow = innerHeight < 480
    const away = (size: number) => size / tall / Math.min(1, camera.aspect)
    const far = MathUtils.lerp(away(isLow ? 11 : 11.6), MODEL_AT.z + away(MODEL_SIZE * (isLow ? 3.3 : 3.6)), t)
    camera.position.set(0, MathUtils.lerp(isLow ? 0.6 : 0.9, 0.5, t), far)
    camera.lookAt(0, MathUtils.lerp(isLow ? 0.6 : 0.9, 0, t), MODEL_AT.z)
  }
}
