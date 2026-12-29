import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import './demo.css'
import { PerspectiveCamera } from 'three'
import { starlight } from '../../src/content/starlight'
import { el } from '../../src/core/dom'
import { renderer, run, show, step, type Screen } from '../../src/core/engine'
import { wakeSound } from '../../src/core/sound'
import { flightHome } from '../../src/finale/flightHome'
import { JARS, type Part } from '../../src/finale/homeCues'
import { save } from '../../src/save/save'
import { preparePlanet } from '../../src/world/planets'
import { sceneIn } from '../../src/world/sky'

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
document.querySelector('#sound')!.remove()
document.querySelector('#full')!.remove()

// He has just won the last jar, and more stars at two of the puzzles. Nothing is stored.
save.earned = JARS.map((id) => starlight(id).reward)
save.stars = { alphaCentauri: 3, trappist1: 2 }

const play = (first: Part) => () => {
  wakeSound()
  show(() => flightHome(() => show(menu), first))
}

function menu(): Screen {
  const { scene } = sceneIn('space', 90)
  const ui = el('div', { class: 'demo-menu' }, el('section', { class: 'panel' }, el('h2', {}, 'The flight home'), el('p', {}, 'About two minutes. The voices are not recorded yet, so your device reads them.'),
    el('button', { class: 'big go', onclick: play('around') }, 'Play'),
    el('button', { onclick: play('past') }, 'Past his stars'),
    el('button', { onclick: play('night') }, 'The sky at home'),
    el('button', { onclick: play('puzzles') }, 'The stars of the puzzles')))
  // The game has made these long before.
  setTimeout(() => (preparePlanet('sun', true), preparePlanet('earth', true)), 400)
  return { scene, camera: new PerspectiveCamera(50, 1, 0.01, 200), ui, update: () => undefined }
}
show(menu)
run()
if (import.meta.env.DEV) Object.assign(window, { demo: { show, step, flightHome, menu, renderer } })
