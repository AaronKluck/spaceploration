import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import '../../src/galaxy/galaxy.css'
import './demo.css'
import { PerspectiveCamera } from 'three'
import type { Station } from '../../src/minigames/echoDeal'
import { el, icon } from '../../src/core/dom'
import { run, show, step, type Screen } from '../../src/core/engine'
import { setRoutes } from '../../src/core/router'
import { wakeSound } from '../../src/core/sound'
import { BlackHole } from '../../src/galaxy/blackHole'
import { echoScreen, type EchoRules } from '../../src/minigames/echo'
import { hush, quiet } from '../../src/narration/narrator'
import { sceneIn } from '../../src/world/sky'

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
document.querySelector('#sound')!.remove()
document.querySelector('#full')!.remove()

const EASY: Station[] = [
  { size: { wide: 5, tall: 3 }, tiles: 9, doors: 1, late: 4, spare: 3, straight: true, gentle: true },
  { size: { wide: 5, tall: 3 }, tiles: 11, doors: 1, late: 4, spare: 2.5, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 2.2, gentle: true },
]
/** Only to feel if it stays interesting. The real levels for two and three stars come later. */
const HARD: Station[] = [
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, late: 4, spare: 1.4, luck: 0.1 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 1, plates: 2, late: 3, spare: 1.5, luck: 0.1 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 1, plates: 2, late: 3, echoes: 2, spare: 1.5, luck: 0.1 },
]
const rules = { kind: 'echo', levels: [EASY, EASY, HARD] } as unknown as EchoRules

const menu = (): Screen => holeScreen(false)

/** The black hole, with or without the menu in front of it. */
function holeScreen(isAlone: boolean): Screen {
  hush()
  quiet()
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  camera.position.z = 20
  const hole = new BlackHole(1.7)
  scene.add(hole.mesh)
  const open = (stars: number) => () => {
    wakeSound()
    show(() => echoScreen({ id: 'echo-demo' as never }, rules, stars))
  }
  const back = el('div', { class: 'screen' }, el('button', { class: 'round top-left', label: 'Back', onclick: () => show(menu) }, icon('back')))
  const ui = isAlone ? back : el('div', { class: 'demo-menu' }, el('section', { class: 'panel' }, el('h2', {}, 'Two of you'),
    el('button', { class: 'go', onclick: open(1) }, 'One star', el('span', {}, 'Three easy stations, for him')),
    el('button', { onclick: open(3) }, 'Three stars', el('span', {}, 'Three hard ones, for you')),
    el('button', { onclick: () => show(() => holeScreen(true)) }, 'Just look', el('span', {}, 'Only the black hole'))))
  return {
    scene, camera, ui,
    update(dt) {
      const isTall = camera.aspect < 1
      camera.position.z = isTall ? 34 : 20
      hole.mesh.position.set(0, isTall && !isAlone ? 5.6 : 0, 0)
      hole.update(dt)
    },
  }
}
setRoutes({ imagined: menu, puzzle: menu } as unknown as Parameters<typeof setRoutes>[0])
show(menu)
run()
if (import.meta.env.DEV) Object.assign(window, { demo: { show, step, echoScreen, rules, menu } })
