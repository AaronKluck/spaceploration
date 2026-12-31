import { Group, Object3D, PerspectiveCamera } from 'three'
import { GALAXY_LINES, JAR_LINES, SHIP_LINES } from '../content/galaxyLines'
import { stops, type StopId } from '../content/stops'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { digMark } from '../minigames/digMark'
import { starsAt } from '../minigames/puzzleStars'
import { starRow } from '../minigames/starPicker'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import './galaxy.css'
import { distanceFor, namePin, Pins } from './pins'
import { RealStars } from './realStars'
import { star, thingModel, type Model } from './star'
import { canWarpTo, nextJarAt } from './unlock'
import { WarpShip } from './warpShip'

type Spot = [x: number, y: number]
type StarColors = [string, string, string]

/** Everything on the page, the nearest first. Close together, and not to scale. */
export const ON_THE_PAGE: { id: 'sun' | StopId | `later${number}`; wide: Spot; tall: Spot; stars: { at: Spot; size: number; colors: StarColors; model?: 'blackHole' }[] }[] = [
  { id: 'sun', wide: [-6.1, -1.5], tall: [-1.6, -3.3], stars: [{ at: [0, 0], size: 0.62, colors: ['#f08a1d', '#ffc94d', '#fff0b8'] }] },
  {
    id: 'alphaCentauri',
    wide: [-2.9, 0.9],
    tall: [1.1, -1.55],
    stars: [
      { at: [-0.42, 0.12], size: 0.56, colors: ['#f2a93b', '#ffdc7a', '#fff6d2'] },
      { at: [0.5, -0.12], size: 0.45, colors: ['#d9701c', '#f9a640', '#ffd98c'] },
      { at: [1.1, 0.5], size: 0.17, colors: ['#8f1408', '#dd3a16', '#ff8a4a'] },
    ],
  },
  // The next stops, in the order of docs/GALAXY.md. When one is built, it gets its own id here.
  { id: 'trappist1', wide: [-0.1, -2.1], tall: [-1.7, -0.5], stars: [{ at: [0, 0], size: 0.24, colors: ['#8f1408', '#d63a1a', '#ff8d55'] }] },
  { id: 'cancri', wide: [1.1, 1.5], tall: [1.6, 0.9], stars: [{ at: [0, 0], size: 0.4, colors: ['#d9801a', '#ffb52e', '#ffe9a8'] }] },
  { id: 'kepler16', wide: [2.4, -1.1], tall: [-1.5, 1.4], stars: [{ at: [-0.18, 0], size: 0.34, colors: ['#d97a20', '#ffb04d', '#ffe0a0'] }, { at: [0.36, 0.16], size: 0.17, colors: ['#8f1408', '#dd3a16', '#ff8a4a'] }] },
  { id: 'betelgeuse', wide: [3.5, 1.8], tall: [1.3, 3.5], stars: [{ at: [0, 0], size: 0.8, colors: ['#8a1a06', '#e2491a', '#ffa35c'] }] },
  { id: 'crab', wide: [5.2, -2], tall: [-1.7, 3.2], stars: [{ at: [0, 0], size: 0.16, colors: ['#7fb8ff', '#cfe6ff', '#ffffff'] }] },
  { id: 'sagittariusA', wide: [6.2, 0.1], tall: [1.25, -3.75], stars: [{ at: [0, 0], size: 0.24, colors: ['#8a1a06', '#ff9a2e', '#fff1b8'], model: 'blackHole' }] },
]

const isStop = (id: string): id is StopId => id in stops

/** The easy map for the stars. He gets here from the easy map of the planets, and his ship takes him on. */
export function starsPage(fromHome = false): Screen {
  if (fromHome) save.shipAt = undefined
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 8)
  const pins = new Pins()
  const ship = new WarpShip()
  ship.group.scale.setScalar(0.36)
  ship.group.userData.star = 'ship'
  scene.add(ship.group)

  const real = new RealStars()
  let tapped = false

  const groups = ON_THE_PAGE.map((entry) => {
    const group = new Group()
    group.userData.star = entry.id
    for (const { at, size, colors, model } of entry.stars) {
      const one = model ? thingModel({ kind: 'star', colors, model }) : star(colors)
      one.position.set(at[0], at[1], 0)
      one.scale.setScalar(size)
      group.add(one)
    }
    scene.add(group)
    pins.add(group, Math.max(...entry.stars.map(({ at, size }) => size - at[1])), pinFor(entry.id))
    return { ...entry, group }
  })

  function pinFor(id: string): HTMLButtonElement {
    const tap = () => choose(id)
    if (id === 'sun') return namePin('Our Sun', tap, 'Our Sun')
    if (!isStop(id)) return withClass(namePin('A star for later', tap, el('span', { class: 'who' }, icon('lock'), '???')), 'locked')
    const { name, lightYears } = stops[id]
    const isLocked = !canWarpTo(id)
    const title = el('span', { class: 'who' }, isLocked && icon('lock'), name)
    const pin = namePin(name, tap, title, el('small', {}, `${Math.round(lightYears).toLocaleString('en-US')} light-years`), el('span', { class: 'marks' }, starsAt(id) > 0 && starRow(id), save.stops.includes(id) && digMark(id)))
    if (isLocked) return withClass(pin, 'locked')
    return save.stops.includes(id) ? pin : withClass(pin, 'hint')
  }

  function choose(id: string): void {
    tapped = true
    if (id === 'ship') {
      play('pop')
      return shipSays(SHIP_LINES.poke)
    }
    if (isStop(id) && canWarpTo(id)) {
      play('tap')
      return go(id === save.shipAt ? { name: 'stop', id } : { name: 'warp', to: id })
    }
    play(id === 'sun' ? 'tap' : 'thunk')
    say(id === 'sun' ? GALAXY_LINES.sun : tooFar())
  }

  function tooFar(): Line {
    const from = nextJarAt()
    return from && from in JAR_LINES ? JAR_LINES[from as keyof typeof JAR_LINES] : GALAXY_LINES.later
  }

  function shipSays(line: Line): void {
    say(line)
    ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  const views = el(
    'div',
    { class: 'views' },
    el('button', { class: 'if-easy', onclick: () => show('near') }, 'Show the real size'),
    el('button', { class: 'if-near go', onclick: () => show('far') }, 'Zoom out'),
    el('button', { class: 'if-far', onclick: () => show('near') }, 'Zoom in'),
    el('button', { class: 'if-near if-far', onclick: () => show('easy') }, 'Back to the easy map'),
  )
  const ui = el('div', { class: 'screen stars', 'data-stars': 'easy' }, pins.root, real.ui, el('button', { class: 'round top-left', label: 'Back to the planets', onclick: () => go({ name: 'map' }) }, icon('back')), views)

  function show(view: 'easy' | 'near' | 'far'): void {
    tapped = true
    ui.dataset.stars = view
    play('tap')
    real.show(view)
    if (view === 'easy') return quiet()
    say(GALAXY_LINES[view])
  }

  const HELLO = 'ship-hello'
  const isNew = !save.told.includes(HELLO)
  remember(save.told, HELLO)
  later(500, () => {
    if (tapped) return
    if (!isNew) return say(save.stops.length ? GALAXY_LINES.again : GALAXY_LINES.first)
    shipSays(SHIP_LINES.hello)
    later(speakingTime(SHIP_LINES.hello.text), () => tapped || say(GALAXY_LINES.first))
  })

  /** It waits beside the star where he is. */
  const home = groups.find(({ id }) => id === save.shipAt) ?? groups[0]

  return {
    scene,
    camera,
    ui,
    tap(ray) {
      if (ui.dataset.stars !== 'easy') return
      let node: Object3D | null = ray.intersectObjects([ship.group, ...groups.map(({ group }) => group)], true)[0]?.object ?? null
      while (node && !node.userData.star) node = node.parent
      if (node) choose(node.userData.star as string)
    },
    update(dt) {
      const isTall = camera.aspect < 1
      for (const { group, wide, tall } of groups) {
        const [x, y] = isTall ? tall : wide
        group.position.set(x, y, 0)
        for (const one of group.children as Model[]) {
          one.rotation.y += dt * 0.08
          one.update?.(dt, 0)
        }
      }
      ship.group.position.copy(home.group.position)
      // On a tall screen, the name of another star is right above the black hole.
      const [right, up] = home.id === 'sun' ? [0.35, 1.15] : isTall && home.id === 'sagittariusA' ? [-1.85, -0.6] : [-0.6, 1.15]
      ship.group.position.x += right
      ship.group.position.y += up
      ship.update(dt, 0)
      const low = innerHeight < 480
      const distance = isTall ? distanceFor(camera, 5.7, 12.6) : distanceFor(camera, 14.8, low ? 7.8 : 7.6)
      // On a low screen, the words at the top need more room.
      camera.position.set(0, low ? 0.35 : 0, distance)
      const isEasy = ui.dataset.stars === 'easy'
      for (const one of [ship.group, ...groups.map(({ group }) => group)]) one.visible = isEasy
      if (isEasy) pins.update(camera)
      real.update(dt)
    },
    dispose: quiet,
  }
}

function withClass(button: HTMLButtonElement, name: string): HTMLButtonElement {
  button.classList.add(name)
  return button
}
