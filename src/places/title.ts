import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { rocketModel } from '../builder/rocketModel'
import { el } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play, wakeSound } from '../core/sound'
import { save, startOver } from '../save/save'
import { Flame, Puffs } from '../world/effects'
import { planet } from '../world/planets'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { Turn } from './turn'

/** How long "Start over" waits for his second press, in milliseconds. */
const SURE_FOR = 5000
const START_OVER = 'Start over'

/** Earth with a rocket flying around it. He can drag to look from any side. */
export function title(): Screen {
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 7)
  const earth = planet('earth')
  earth.group.scale.setScalar(2.3)
  scene.add(earth.group)

  const rocket = rocketModel({ stack: ['engine', 'fuel', 'oxygen', 'cabin'], left: true, right: true, fins: true })
  rocket.group.scale.setScalar(0.42)
  const flame = new Flame(1)
  rocket.group.add(flame.group)
  const puffs = new Puffs(70)
  scene.add(rocket.group, puffs.mesh)

  let sure = false
  const again: HTMLButtonElement = el(
    'button',
    {
      class: 'quiet',
      onclick: () => {
        // Two presses, so a stray tap cannot wipe his progress.
        if (!sure) {
          sure = true
          again.textContent = 'Erase everything? Tap again'
          later(SURE_FOR, calmDown)
          return
        }
        startOver()
        again.remove()
        playButton.textContent = 'Play'
      },
    },
    START_OVER,
  )
  function calmDown(): void {
    sure = false
    again.textContent = START_OVER
  }
  const started = save.visited.length > 0 || save.design.stack.length > 0
  const playButton = el(
    'button',
    {
      class: 'big go',
      onclick: () => {
        wakeSound()
        play('sparkle')
        go({ name: 'map' })
      },
    },
    started ? 'Keep playing' : 'Play',
  )
  const ui = el('div', { class: 'screen title' }, el('h1', {}, 'Spaceploration'), playButton, started && again)

  const view = new Turn(new Vector3(0, 0, 1))
  let time = 0
  let clock = 0
  const ahead = new Vector3()
  const at = (t: number, out: Vector3) => out.set(Math.cos(t) * 3.5, Math.sin(t) * 1.1 + 0.2, Math.sin(t) * 3.5)
  const up = new Vector3(0, 1, 0)

  return {
    scene,
    camera,
    ui,
    hold: (down) => void (view.held = down),
    drag: (dx, dy) => view.drag(dx, dy, true),
    update(dt) {
      time += dt
      earth.ball.rotation.y += dt * 0.12
      at(-time * 0.5, rocket.group.position)
      at(-time * 0.5 - 0.05, ahead).sub(rocket.group.position).normalize()
      rocket.group.quaternion.setFromUnitVectors(up, ahead)
      flame.power(0.8)
      clock += dt
      if (clock > 0.08) {
        clock = 0
        puffs.add(rocket.group.position.clone().addScaledVector(ahead, -0.35), ahead.clone().multiplyScalar(-0.3), 0.16, 1.8)
      }
      puffs.update(dt)
      const wide = camera.aspect > 1
      const distance = Math.max(12.5, 8.4 / (2 * Math.tan(MathUtils.degToRad(18)) * camera.aspect))
      view.update(dt, false)
      // The camera goes around, so the sky and the rocket turn along with Earth.
      camera.quaternion.copy(view.now).invert()
      camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion)
      // Leave room for the words: beside the planet when wide, under it when tall.
      if (wide) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.21, 0, innerWidth, innerHeight)
      else camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.18, innerWidth, innerHeight)
    },
  }
}
