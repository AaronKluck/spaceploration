import { MathUtils, Object3D, PerspectiveCamera } from 'three'
import { PIECE_LINES, STAR_MAP_LINES } from '../content/lines'
import { places, type PlaceId, type Sight } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { calm, later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { hush, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { Card } from '../places/card'
import { remember, save } from '../save/save'
import { light } from '../world/paint'
import { planet } from '../world/planets'
import { sceneIn } from '../world/sky'
import { canVisit } from './goals'
import { CROSSING_FOUND, foundCrossing, hasEnough, hasPiece, hearsRuins, LINES, piecesFound, piecesWanted } from './pieces'
import './starMap.css'
import { crossing, hole, piece, stone } from './starMapModels'
import { isCrossing, planetAt, SLOTS } from './starMapPlan'

/** Remembered with the tips, after the first time he sees the map. */
export const STAR_MAP_SEEN = 'star-map-seen'
/** How much has to fit on the screen: the stone, and the planets around it. */
const FITS = 11.8
/** Everything sits this much lower, so that nothing hides behind what he is told. */
const LOWER = 0.55
/** On a low screen, the words take more of the height. */
const LOW_SCREEN = { fits: 13.6, lower: 1.5 }

/** The strange pieces from the moons, put together. He finds the spot where their lines cross. */
export function starMap(): Screen {
  const { scene } = sceneIn('space', 90)
  const camera = new PerspectiveCamera(30, 1, 0.1, 200)
  light(scene, 7)
  const board = stone()
  scene.add(board)
  for (const slot of SLOTS) {
    const shown = hasPiece(slot.moon) ? piece(slot) : hole(slot)
    shown.userData.moon = slot.moon
    board.add(shown)
  }
  for (const id of LINES) {
    const { group } = planet(id, true)
    const { x, y } = planetAt(id)
    group.position.set(x, y, 0.1)
    group.scale.setScalar(id === 'saturn' ? 0.36 : 0.45)
    if (id === 'saturn') group.rotation.x = 0.28
    board.add(group)
  }
  const { group: middle, shine } = crossing(SLOTS.filter(({ moon }) => hasPiece(moon)))
  board.add(middle)

  const card = new Card(() => {
    quiet()
    hush()
  })
  const { icon: mark, label } = TRUTH.madeUp
  const ui = el(
    'div',
    { class: 'screen star-map' },
    el('button', { class: 'round top-left', label: 'Back to the map', onclick: () => go({ name: 'map' }) }, icon('back')),
    el(
      'div',
      { class: 'heading' },
      el('p', { class: 'badge', 'data-level': 'madeUp' }, el('span', { class: 'icon' }, mark), label),
      el('h1', {}, 'Star map'),
      el('p', {}, `${piecesFound()} of ${piecesWanted()} pieces`),
    ),
    card.root,
  )

  /** Says one line after another, until he taps something. */
  let talk = 0
  function tell(...[line, ...rest]: Line[]): void {
    const mine = ++talk
    say(line)
    if (rest.length) later(speakingTime(line.text), () => mine === talk && tell(...rest))
  }

  function whatNow(): Line {
    if (!hasEnough()) return STAR_MAP_LINES.more
    if (!foundCrossing()) return STAR_MAP_LINES.cross
    return hearsRuins() ? STAR_MAP_LINES.beep : STAR_MAP_LINES.listen
  }

  function openPiece(moon: PlaceId): void {
    const { name, moonOf }: Sight = places[moon]
    if (hasPiece(moon)) {
      play('ping')
      card.open(name, el('p', {}, 'You found this piece!'))
      return tell(STAR_MAP_LINES.found)
    }
    if (!canVisit(moon)) {
      play('thunk')
      card.close()
      return tell(STAR_MAP_LINES.far)
    }
    play('tap')
    const there = save.visited.includes(moon)
    card.open(name, el('p', {}, 'A piece is hiding here!'), el('button', { class: 'big go', onclick: () => go(there ? { name: 'place', id: moon } : { name: 'map', around: moonOf }) }, 'Let’s go!'))
    tell(PIECE_LINES[moon]!)
  }

  function tapMiddle(isRight: boolean): void {
    if (card.isOpen) card.close()
    if (!hasEnough() || foundCrossing()) return tell(whatNow())
    if (!isRight) {
      play('thunk')
      return tell(STAR_MAP_LINES.miss)
    }
    remember(save.told, CROSSING_FOUND)
    play('fanfare')
    tell(STAR_MAP_LINES.right, whatNow())
  }

  const isNew = !save.told.includes(STAR_MAP_SEEN)
  remember(save.told, STAR_MAP_SEEN)
  later(500, () => (isNew ? tell(STAR_MAP_LINES.intro, STAR_MAP_LINES.voyager, whatNow()) : tell(whatNow())))

  let time = 0
  let beepIn = 1
  return {
    scene,
    camera,
    ui,
    tap(ray) {
      const [hit] = ray.intersectObject(board, true)
      if (!hit) return
      let node: Object3D | null = hit.object
      while (node && !node.userData.moon) node = node.parent
      if (node) openPiece(node.userData.moon as PlaceId)
      else tapMiddle(isCrossing(board.worldToLocal(hit.point.clone())))
    },
    update(dt) {
      time += dt
      middle.visible = foundCrossing()
      const grow = calm.matches ? 0.5 : (time * 0.7) % 1
      shine.scale.setScalar(1 + grow * 1.6)
      if (!calm.matches) board.rotation.set(Math.sin(time * 0.4) * 0.05 - 0.12, Math.sin(time * 0.3) * 0.09, 0)
      if (hearsRuins() && (beepIn -= dt) < 0) {
        beepIn = 5
        play('ping')
      }
      const { fits, lower } = innerHeight < 480 ? LOW_SCREEN : { fits: FITS, lower: LOWER }
      const tall = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2))
      camera.position.set(0, lower, fits / tall / Math.min(1, camera.aspect))
    },
    dispose: quiet,
  }
}
