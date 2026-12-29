import { AdditiveBlending, Color, InstancedMesh, MathUtils, MeshBasicMaterial, Object3D, PerspectiveCamera, PlaneGeometry } from 'three'
import { SHIP_LINES } from '../content/galaxyLines'
import { stops, type StopId } from '../content/stops'
import { TRUTH } from '../content/truth'
import { el } from '../core/dom'
import { calm, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, rumble } from '../core/sound'
import { quiet, say, speakingTime } from '../narration/narrator'
import { quality } from '../core/quality'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { save } from '../save/save'
import { jumpLength, rounded } from './distance'
import { distanceFor } from './pins'
import './galaxy.css'
import { WarpShip } from './warpShip'

/** In seconds: the rings light up, then it is off, and then it slows down again. */
const CHARGED = 2.4
const SLOWING = 7
const THERE = 8.2
const FAR = 26
const COLORS = ['#ffffff', '#8ff4ff', '#ff9adf', '#ffe08a']

/** The jump to another star. All made up, so the screen has the pink frame, and the ship does the talking. Only the two distances are real. */
export function warp(to: StopId): Screen {
  const { scene, sky } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 4)
  const ship = new WarpShip()
  scene.add(ship.group)
  const streaks = new Streaks(quality.light ? 130 : 240)
  scene.add(streaks.mesh)

  const { icon } = TRUTH.madeUp
  const far = el('b', {}, '0')
  const { name, lightYears } = stops[to]
  const jump = jumpLength(save.shipAt && stops[save.shipAt], stops[to])
  const ui = el(
    'div',
    { class: 'screen warp can-skip' },
    el('div', { class: 'pretend' }),
    // Once is enough.
    !save.stops.length && el('p', { class: 'badge', 'data-level': 'madeUp' }, el('span', { class: 'icon' }, icon), 'Warp is made up'),
    el('dl', { class: 'light-years' }, el('div', {}, el('dt', {}, 'This jump'), el('dd', {}, far, ' light-years')), el('div', {}, el('dt', {}, 'From home'), el('dd', {}, el('b', {}, rounded(lightYears)), ' light-years'))),
    el('button', { class: 'skip', label: `Skip to ${name}`, onclick: arrive }, 'Skip'),
  )

  let time = 0
  let off = false
  let arrived = false
  say(SHIP_LINES.go)
  ship.talk(speakingTime(SHIP_LINES.go.text) / 1000 - 1)
  play('hum')

  function arrive(): void {
    if (arrived) return
    arrived = true
    play('sparkle')
    go({ name: 'stop', id: to })
  }

  return {
    scene,
    camera,
    ui,
    update(dt) {
      time += dt
      const charge = MathUtils.clamp(time / CHARGED, 0, 1)
      const speed = MathUtils.smoothstep(time, CHARGED, CHARGED + 0.7) * (1 - MathUtils.smoothstep(time, SLOWING, THERE))
      if (time > CHARGED && !off) {
        off = true
        play('boom')
        quiet()
      }
      ship.update(dt, charge)
      // It leans back while the rings light up, and then shoots forward.
      const lean = calm.matches ? 0 : -0.7 * MathUtils.smoothstep(time, 0.6, CHARGED) * (1 - speed) + 0.5 * speed
      ship.group.position.x = MathUtils.damp(ship.group.position.x, lean, 7, dt)
      ship.group.scale.set(1 + 0.12 * speed, 1 - 0.05 * speed, 1 - 0.05 * speed)
      streaks.update(dt, calm.matches ? speed * 0.12 : speed)
      if (!calm.matches) sky.mesh.rotation.y += dt * 0.25 * speed
      rumble(0.1 * charge + 0.35 * speed)
      far.textContent = rounded(jump * MathUtils.smoothstep(time, CHARGED, SLOWING))
      const shake = calm.matches ? 0 : 0.03 * speed
      camera.position.set((Math.random() - 0.5) * shake, 0.25 + (Math.random() - 0.5) * shake, distanceFor(camera, 5.4, 5.2))
      if (time > THERE) arrive()
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}

/** Stars that turn into long lines as the ship speeds up. */
export class Streaks {
  readonly mesh: InstancedMesh
  private readonly list: { x: number; y: number; z: number; fast: number }[]
  private readonly one = new Object3D()

  constructor(count: number) {
    const material = new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false, opacity: 0.85 })
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 0.035), material, count)
    this.mesh.frustumCulled = false
    this.list = Array.from({ length: count }, (_, i) => {
      this.mesh.setColorAt(i, new Color(COLORS[i % COLORS.length]))
      const near = Math.random()
      // Some fly past in front of the ship, but never across its face.
      const y = (0.95 + Math.random() * 7) * (Math.random() < 0.5 ? 1 : -1)
      return { x: (Math.random() - 0.5) * FAR * 2, y: near > 0.8 ? y : (Math.random() - 0.5) * 16, z: near > 0.8 ? 2 : -2 - Math.random() * 12, fast: 0.6 + Math.random() * 0.8 }
    })
  }

  update(dt: number, speed: number): void {
    this.list.forEach((s, i) => {
      s.x -= dt * s.fast * (0.4 + speed * 60)
      if (s.x < -FAR) s.x += FAR * 2
      this.one.position.set(s.x, s.y, s.z)
      this.one.scale.set(0.035 + speed * 6 * s.fast, 1, 1)
      this.one.updateMatrix()
      this.mesh.setMatrixAt(i, this.one.matrix)
    })
    this.mesh.instanceMatrix.needsUpdate = true
  }
}
