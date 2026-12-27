import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import '../../src/galaxy/galaxy.css'
import './demo.css'
import { PerspectiveCamera, Scene, Color } from 'three'
import { el, icon } from '../../src/core/dom'
import { run, show, step, type Screen } from '../../src/core/engine'
import { wakeSound } from '../../src/core/sound'
import { hush, quiet } from '../../src/narration/narrator'
import { gardenDemo } from './gardenDemo'
import { twinDemo } from './twinDemo'

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
document.querySelector('#sound')!.remove()
document.querySelector('#full')!.remove()

export function menu(): Screen {
  hush()
  quiet()
  const scene = new Scene()
  scene.background = new Color('#2a1548')
  const open = (make: () => Screen) => () => { wakeSound(); show(make) }
  const ui = el('div', { class: 'demo-menu' }, el('section', { class: 'panel' }, el('h2', {}, 'Two suns: which puzzle?'),
    el('button', { class: 'go', onclick: open(() => gardenDemo(1, menu)) }, 'Long shadows', el('span', {}, 'One star: three small gardens')),
    el('button', { onclick: open(() => gardenDemo(3, menu)) }, 'Long shadows, hard', el('span', {}, 'About three stars, to see if it stays interesting')),
    el('button', { class: 'go', onclick: open(() => twinDemo(1, menu)) }, 'Two shadows', el('span', {}, 'One star: three small towers')),
    el('button', { onclick: open(() => twinDemo(3, menu)) }, 'Two shadows, hard', el('span', {}, 'About three stars'))))
  return { scene, camera: new PerspectiveCamera(), ui, update() {} }
}
export const back = (leave: () => Screen) => el('button', { class: 'round top-left', label: 'Back', onclick: () => show(leave) }, icon('back'))
show(menu)
run()
if (import.meta.env.DEV) Object.assign(window, { demo: { show, step, gardenDemo, twinDemo, menu } })
