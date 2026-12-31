import { MathUtils, PerspectiveCamera, Vector3, type Object3D } from 'three'
import { imaginedLines } from '../content/galaxyLines'
import { PUZZLE_STAR_LINES } from '../content/lines'
import { stops, type MadeUp, type SortCard, type Stop, type StopId } from '../content/stops'
import { el, icon } from '../core/dom'
import { calm, later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { starsAt } from '../minigames/puzzleStars'
import { starPicker, starRow } from '../minigames/starPicker'
import { hush, quiet, say, speak, speakingTime, type Line } from '../narration/narrator'
import { badge } from '../places/badge'
import { Card } from '../places/card'
import { remember, save } from '../save/save'
import { darkForestWorld } from './darkForest'
import { duskWorld } from './duskMoon'
import './galaxy.css'
import { goldenStationWorld } from './goldenStation'
import { lavaShoreWorld } from './lavaShore'
import { distanceFor, Pins } from './pins'
import { postWorld } from './postWorld'
import { stationWorld } from './oldStation'
import { shoreWorld } from './shore'
import { sortCards } from './sortCards'
import { WarpShip } from './warpShip'
import type { World } from './world'

/** Every stop has its own. */
const WORLDS: Record<StopId, () => World> = { alphaCentauri: shoreWorld, trappist1: darkForestWorld, cancri: lavaShoreWorld, kepler16: duskWorld, betelgeuse: postWorld, crab: stationWorld, sagittariusA: goldenStationWorld }

/** The made-up world on one of the painted planets, and the way to the puzzle. It has a pink edge the whole time. */
export function imaginedScreen(id: StopId): Screen {
  const stop: Stop = stops[id]
  const { imagined } = stop
  const { cards } = imagined
  const lines = imaginedLines(stop)
  const world = WORLDS[id]()
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  const ship = new WarpShip()
  ship.group.scale.setScalar(0.34)
  world.scene.add(ship.group)

  const hasPrize = (): boolean => starsAt(id) > 0
  const SORTED = `sorted-${id}`
  const seenKey = (thing: MadeUp): string => `imagined-${id}-${thing.id}`
  const hasSeen = (thing: MadeUp): boolean => save.told.includes(seenKey(thing))
  const sawAll = (): boolean => imagined.things.every(hasSeen)
  let toldAll = sawAll()
  let at: MadeUp | undefined

  const pins = new Pins()
  const spots = imagined.things.map((thing) => {
    const spot = el('button', { class: 'spot', label: thing.name, onclick: () => look(thing) }, el('span', { class: 'plus' }))
    const { at: model, size } = world.things[thing.id]
    pins.add(model, size, spot)
    return { thing, spot }
  })
  const card = new Card(() => {
    at = undefined
    mark()
    quiet()
    hush()
    if (!sawAll() || toldAll) return
    toldAll = true
    shipSays(lines.seenAll)
  })
  const call = el('button', { class: 'big', onclick: startPuzzle }, imagined.call, hasPrize() && starRow(id))
  const dig = imagined.dig && el('button', { class: 'big to-dig', onclick: () => go({ name: 'dig', id }) }, save.dug.includes(id) ? 'Dig again' : `Dig for ${imagined.dig.treasure.name}!`)
  const next = el('button', { class: hasPrize() ? 'big go' : 'big', onclick: () => go({ name: 'stars' }) }, 'Where next?')
  const frame = el('div', { class: 'pretend' })
  const ui = el(
    'div',
    { class: 'screen stop imagined' },
    pins.root,
    frame,
    el('button', { class: 'round top-left', label: 'Back to the painted planets', onclick: () => go({ name: 'stop', id, isPainted: true }) }, icon('back')),
    el('div', { class: 'heading' }, !!cards && badge('madeUp'), el('h1', {}, imagined.name)),
    el('div', { class: 'corner' }, hasPrize() && next, dig, call),
    card.root,
  )

  function mark(): void {
    for (const { thing, spot } of spots) {
      spot.classList.toggle('found', hasSeen(thing))
      spot.classList.toggle('open', at === thing)
    }
    call.classList.toggle('go', sawAll() && !hasPrize())
    ui.classList.toggle('reading', !!at)
  }

  function startPuzzle(): void {
    if (!hasPrize()) return go({ name: 'puzzle', id })
    play('tap')
    card.open('How tricky?', starPicker(id))
    ui.classList.add('reading')
    say(PUZZLE_STAR_LINES.pick)
  }

  /** The real part comes first, and then what we made up about it. */
  function look(thing: MadeUp): void {
    at = thing
    const { real, pretend } = lines.things[imagined.things.indexOf(thing)]
    play('ping')
    quiet()
    const more = el('button', { class: 'go imagine', onclick: () => pretending() }, cards ? 'Let’s imagine!' : 'Tell me more!')
    card.open(thing.name, badge(thing.real.level), el('p', {}, real.text), more)
    speak(real)
    mark()
    function pretending(): void {
      const half = el('div', { class: 'made-up' }, !!cards && badge('madeUp'), el('p', {}, pretend.text))
      more.replaceWith(half)
      half.scrollIntoView({ block: 'end', behavior: 'smooth' })
      remember(save.told, seenKey(thing))
      world.poke(thing.id)
      speak(pretend)
      ship.talk(speakingTime(pretend.text) / 1000 - 1)
      mark()
    }
  }

  function shipSays(line: Line): void {
    say(line)
    ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  // ---------- When he comes in ----------

  if (cards && hasPrize() && !save.told.includes(SORTED)) later(700, () => sort(cards))
  else {
    const isNew = !save.told.includes(lines.hello.id)
    later(600, () => at || (isNew ? shipSays(lines.hello) : hasPrize() || (sawAll() && shipSays(lines.seenAll))))
    remember(save.told, lines.hello.id)
  }
  mark()

  function sort(cards: SortCard[]): void {
    ui.classList.add('reading')
    ui.append(
      sortCards(stop, cards, () => {
        remember(save.told, SORTED)
        ui.classList.remove('reading')
        ship.talk(4)
      }),
    )
  }

  // ---------- Every frame ----------

  const target = new Vector3(0, 1.75, 0)
  let distance = 0
  let turn = 0

  return {
    scene: world.scene,
    camera,
    ui,
    tap(ray) {
      const hit = ray.intersectObjects(imagined.things.map((thing) => world.things[thing.id].at.parent!).filter((o) => o !== world.scene), true)[0]
      const thing = hit && imagined.things.find(({ id: which }) => isInside(hit.object, world.things[which].at.parent!))
      if (thing) look(thing)
    },
    update(dt) {
      const isTall = camera.aspect < 1
      const goal = isTall ? distanceFor(camera, 5.6, 6.4) : distanceFor(camera, 9.6, 5.6)
      const isReading = ui.classList.contains('reading')
      const seen = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * goal
      // The card is on the right, or at the bottom of a tall screen.
      const [x, y] = [isReading && !isTall ? seen * camera.aspect * 0.14 : 0, 1.75 - (isTall ? seen * (isReading ? 0.16 : 0.03) : 0)]
      const k = distance && !calm.matches ? 1 - Math.exp(-3 * dt) : 1
      distance = distance ? MathUtils.lerp(distance, goal, k) : goal
      target.x += (x - target.x) * k
      target.y += (y - target.y) * k
      // Only the look goes down, never the camera, or it would sink into the ground.
      camera.position.set(target.x, 2, distance)
      // On a small screen the card covers more than that, so he also looks a bit to the side. Half of the card is 195 pixels.
      const aside = isReading && !isTall ? Math.max(0, 195 / innerWidth - 0.14) * seen * camera.aspect : 0
      turn += (aside - turn) * k
      camera.lookAt(target.x + turn, target.y, 0)
      ship.group.position.set(target.x + (isTall ? 1.1 : seen * camera.aspect * 0.29), target.y + seen * (isTall ? 0.3 : 0.27), 0)
      ship.update(dt, 0)
      world.update(dt)
      camera.updateMatrixWorld()
      pins.update(camera)
    },
    dispose: quiet,
  }
}

function isInside(part: Object3D, whole: Object3D): boolean {
  for (let node: Object3D | null = part; node; node = node.parent) if (node === whole) return true
  return false
}
