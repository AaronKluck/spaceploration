import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import './demo.css'
import { PerspectiveCamera, Scene } from 'three'
import { el } from '../../src/core/dom'
import { renderer, run, show, step, type Screen } from '../../src/core/engine'
import { wakeSound } from '../../src/core/sound'
import { CloseHole } from '../../src/finale/closeHole'
import { duckFall, type Part } from '../../src/finale/duckFall'

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
document.querySelector('#sound')!.remove()
document.querySelector('#full')!.remove()

const play = (first: Part) => () => {
  wakeSound()
  show(() => duckFall(() => show(menu), first))
}

function menu(): Screen {
  const scene = new Scene()
  const camera = new PerspectiveCamera(50, 1, 0.01, 100)
  const hole = new CloseHole(-12)
  scene.add(hole.mesh)
  const ui = el('div', { class: 'demo-menu' }, el('section', { class: 'panel' }, el('h2', {}, 'The duck and the black hole'), el('p', {}, 'About a minute and a half. The voices are not recorded yet, so your device reads them.'),
    el('button', { class: 'big go', onclick: play('close') }, 'Play'),
    el('button', { onclick: play('drop') }, 'From the ship'),
    el('button', { onclick: play('ride') }, 'Through its camera'),
    el('button', { onclick: play('noodle') }, 'Spaghetti')))
  return {
    scene, camera, ui,
    update(dt) {
      camera.position.set(0, 3, camera.aspect < 1 ? 24 : 15)
      camera.lookAt(0, 0, 0)
      camera.updateMatrixWorld()
      hole.update(dt, camera)
    },
    dispose: () => hole.dispose(),
  }
}
show(menu)
run()
if (import.meta.env.DEV) Object.assign(window, { demo: { show, step, duckFall, menu, renderer } })
