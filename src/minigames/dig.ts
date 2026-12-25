import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  PerspectiveCamera,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { thumbnail } from '../builder/thumbnails'
import { DIG_LINES } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { placeLines } from '../content/script'
import { el, icon } from '../core/dom'
import { later, newScene, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Debris, Puffs } from '../world/effects'
import { astronaut } from '../world/props'
import { light, plastic, solid, stars } from '../world/toy'
import { COLS, frosty, ICE, newBoard, nextIce, reachable, type Cell } from './digBoard'
import { surroundings, TOP } from './digScenery'

const HINT_AFTER = 9

/** Tap blocks to dig down and find all the ice. */
export function digScreen(id: PlaceId): Screen {
  const place = places[id]
  const rules = place.dig
  const scene = newScene(place.land.sky)
  const camera = new PerspectiveCamera(36, 1, 0.1, 200)
  light(scene, 8, new Vector3(-5, 9, 10))
  if (id === 'moon') scene.add(stars(90).mesh)

  const board = newBoard()
  const blockShape = new RoundedBoxGeometry(0.96, 0.96, 0.96, 4, 0.09)
  const knob = new CylinderGeometry(0.17, 0.17, 0.12, 18)
  const iceShape = new IcosahedronGeometry(0.36, 0)
  const iceMaterial = new MeshPhysicalMaterial({ color: '#8fe6f2', emissive: '#1a8fb0', emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true })
  const blocks = new Map<Cell, Group>()
  const gems = new Map<Cell, Mesh>()
  const at = (c: Cell) => new Vector3(c.col - (COLS - 1) / 2, TOP - 0.5 - c.row, 0)

  for (const cell of board.flat()) {
    const block = new Group()
    const paint = rules.blocks[cell.row]
    block.add(solid(blockShape, paint))
    // Knobs on the front, like bricks.
    for (const [x, y] of [[-0.22, 0.22], [0.22, 0.22], [-0.22, -0.22], [0.22, -0.22]]) {
      const k = solid(knob, paint)
      k.rotation.x = Math.PI / 2
      k.position.set(x, y, 0.52)
      block.add(k)
    }
    block.position.copy(at(cell))
    block.userData.cell = cell
    blocks.set(cell, block)
    scene.add(block)
  }
  scene.add(surroundings(rules.blocks, rules.dark))
  const buddy = astronaut()
  buddy.scale.setScalar(1.5)
  buddy.position.set(-COLS / 2 - 1.2, TOP, 0.6)
  buddy.rotation.y = 0.5
  scene.add(buddy)

  const puffs = new Puffs(100)
  const debris = new Debris(9, null)
  scene.add(puffs.mesh)

  /** Frost only shows on blocks he can reach, so digging uncovers new clues. */
  function showFrost(): void {
    for (const [cell, block] of blocks) {
      if (!reachable(board, cell) || !frosty(board, cell)) continue
      const icy = new Color(rules.blocks[cell.row]).lerp(new Color('#8fdcf5'), 0.82)
      for (const piece of block.children) (piece as Mesh).material = plastic(`#${icy.getHexString()}`)
    }
  }
  showFrost()

  let found = 0
  let digsWithoutIce = 0
  let clock = 0
  let doneAt = Infinity
  let hintCell: Cell | undefined

  const counters = Array.from({ length: ICE }, () => el('i'))
  const counter = el('div', { class: 'panel ice-count', label: 'Ice found', role: 'img' }, ...counters)
  const ui = el(
    'div',
    { class: 'screen dig' },
    el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id }) }, icon('back')),
    counter,
  )

  function dig(cell: Cell): void {
    if (cell.open || found === ICE) return
    const block = blocks.get(cell)!
    if (!reachable(board, cell)) {
      play('thunk')
      say(DIG_LINES.buried)
      block.userData.wiggle = 0.35
      return
    }
    cell.open = true
    hintCell = undefined
    play('crunch')
    shatter(block, cell)
    showFrost()
    if (cell.ice) return reveal(cell)
    if (++digsWithoutIce >= HINT_AFTER) {
      digsWithoutIce = 0
      hintCell = nextIce(board)
      say(DIG_LINES.hint)
    }
  }

  function shatter(block: Group, cell: Cell): void {
    const paint = (block.children[0] as Mesh).material as MeshPhysicalMaterial
    block.removeFromParent()
    for (let i = 0; i < 7; i++) {
      const bit = solid(new BoxGeometry(0.24, 0.24, 0.24), paint)
      bit.position.copy(at(cell)).add(new Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, 0.4))
      scene.add(bit)
      debris.add(bit, new Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 2.5, 3 + Math.random() * 2), 9)
    }
    puffs.burst(at(cell), 7, 1.6, 0.4, [rules.blocks[cell.row], '#ffffff'], 0.8)
  }

  function reveal(cell: Cell): void {
    const gem = new Mesh(iceShape, iceMaterial)
    gem.position.copy(at(cell))
    gem.userData.age = 0
    scene.add(gem)
    gems.set(cell, gem)
    counters[found].classList.add('got')
    found++
    digsWithoutIce = 0
    play('sparkle')
    puffs.burst(at(cell), 12, 2.4, 0.2, ['#8fe6f2', '#ffffff'], 0.9)
    if (found === ICE) doneAt = clock + 1.1
  }

  function celebrate(): void {
    doneAt = Infinity
    const first = !save.earned.includes(rules.reward)
    remember(save.earned, rules.reward)
    play('fanfare')
    const picture = el('img')
    picture.src = thumbnail(rules.reward)
    picture.alt = ''
    const steps = rules.steps.map((text) => el('li', {}, text))
    counter.hidden = true
    ui.append(
      el(
        'section',
        { class: 'panel reward' },
        el('h2', {}, first ? `You earned: ${rules.rewardName}!` : 'You found all the ice!'),
        picture,
        el('ol', {}, ...steps),
        el('button', { class: 'big go', onclick: () => go({ name: 'map' }) }, 'Where next?'),
      ),
    )
    tellSteps(steps, 0)
  }

  function tellSteps(steps: HTMLElement[], i: number): void {
    if (i >= steps.length) return
    steps[i].classList.add('on')
    say(placeLines(id).digSteps[i])
    later(1500 + rules.steps[i].length * 75, () => tellSteps(steps, i + 1))
  }

  later(500, () => say(placeLines(id).dig))

  return {
    scene,
    camera,
    ui,
    tap(ray) {
      let node: Object3D | null = ray.intersectObjects([...blocks.values()].filter((b) => b.parent), true)[0]?.object ?? null
      while (node && !node.userData.cell) node = node.parent
      if (node) dig(node.userData.cell as Cell)
    },
    update(dt) {
      clock += dt
      for (const [cell, block] of blocks) {
        const w = (block.userData.wiggle as number) ?? 0
        block.userData.wiggle = Math.max(0, w - dt)
        block.rotation.z = Math.sin(w * 50) * w * 0.25
        block.scale.setScalar(cell === hintCell ? 1 + Math.sin(clock * 7) * 0.06 : 1)
      }
      if (hintCell && Math.random() < dt * 8) puffs.burst(at(hintCell).setZ(0.7), 2, 1, 0.16, ['#8fe6f2', '#ffffff'], 0.7)
      for (const gem of gems.values()) {
        gem.userData.age += dt
        gem.rotation.y += dt * 1.5
        gem.scale.setScalar(MathUtils.smoothstep(gem.userData.age, 0, 0.3) * (1 + Math.sin(gem.userData.age * 3) * 0.05))
      }
      buddy.position.y = TOP + Math.abs(Math.sin(clock * 5)) * (found === ICE ? 0.5 : 0)
      if (clock > doneAt) celebrate()
      debris.update(dt)
      puffs.update(dt)
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(8.2 / (2 * half), (COLS + 1.4) / (2 * half * camera.aspect))
      camera.position.set(0, 0.5, distance)
      camera.lookAt(0, -0.15, 0)
    },
    dispose: quiet,
  }
}
