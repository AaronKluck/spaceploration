import {
  Fog,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  PerspectiveCamera,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { thumbnail } from '../builder/thumbnails'
import { DIG_LINES } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { placeLines } from '../content/script'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { quiet, say } from '../narration/narrator'
import { remember, save } from '../save/save'
import { Debris, Puffs } from '../world/effects'
import { astronaut } from '../world/props'
import { light, mix, paint, solid } from '../world/paint'
import { sceneIn } from '../world/sky'
import { boulder } from '../world/terrain'
import { COLS, nearTreasure, newBoard, nextTreasure, reachable, TREASURES, type Cell } from './digBoard'
import { blockShape, surroundings, TOP } from './digScenery'

const HINT_AFTER = 9

/** Tap blocks to dig down and find all the treasure. */
export function digScreen(id: PlaceId): Screen {
  const place = places[id]
  const { world, dig: rules } = place
  const { treasure } = rules
  const { scene } = sceneIn(world.sky, 400)
  const camera = new PerspectiveCamera(36, 1, 0.1, 500)
  light(scene, 8, new Vector3(-5, 9, 10))
  if (world.haze) scene.fog = new Fog(world.haze, 30, 200)

  const board = newBoard()
  const gemShape = new IcosahedronGeometry(0.36, 0)
  const gemMaterial = new MeshPhysicalMaterial({ color: treasure.color, emissive: treasure.glow, emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true })
  const blocks = new Map<Cell, Group>()
  const gems = new Map<Cell, Mesh>()
  const at = (c: Cell) => new Vector3(c.col - (COLS - 1) / 2, TOP - 0.5 - c.row, 0)

  for (const cell of board.flat()) {
    const block = new Group()
    block.add(solid(blockShape(cell.row * 3 + cell.col), paint(world.layers[cell.row], 'rock')))
    block.position.copy(at(cell))
    block.userData.cell = cell
    blocks.set(cell, block)
    scene.add(block)
  }
  scene.add(surroundings(id, world))
  const buddy = astronaut()
  buddy.scale.setScalar(1.5)
  buddy.position.set(-COLS / 2 - 1.2, TOP, 0.6)
  buddy.rotation.y = 0.5
  scene.add(buddy)

  const puffs = new Puffs(100)
  const debris = new Debris(9, null)
  scene.add(puffs.mesh)

  /** Clues only show on blocks he can reach, so digging uncovers new ones. */
  function showClues(): void {
    for (const [cell, block] of blocks) {
      if (!reachable(board, cell) || !nearTreasure(board, cell)) continue
      ;(block.children[0] as Mesh).material = paint(mix(world.layers[cell.row], treasure.clue, 0.9), 'frost')
    }
  }
  showClues()

  let found = 0
  let emptyDigs = 0
  let clock = 0
  let doneAt = Infinity
  let hintCell: Cell | undefined

  const counters = Array.from({ length: TREASURES }, () => el('i'))
  const counter = el('div', { class: 'panel found-count', label: `Found: ${treasure.name}`, role: 'img' }, ...counters)
  counter.style.setProperty('--found', treasure.color)
  const ui = el(
    'div',
    { class: 'screen dig' },
    el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id }) }, icon('back')),
    counter,
  )

  function dig(cell: Cell): void {
    if (cell.open || found === TREASURES) return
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
    showClues()
    if (cell.treasure) return reveal(cell)
    if (++emptyDigs >= HINT_AFTER) {
      emptyDigs = 0
      hintCell = nextTreasure(board)
      say(DIG_LINES.hint)
    }
  }

  function shatter(block: Group, cell: Cell): void {
    const { material } = block.children[0] as Mesh<BufferGeometry, Material>
    block.removeFromParent()
    for (let i = 0; i < 7; i++) {
      const bit = solid(boulder(), material)
      bit.scale.setScalar(0.2 + Math.random() * 0.25)
      bit.position.copy(at(cell)).add(new Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, 0.4))
      scene.add(bit)
      debris.add(bit, new Vector3((Math.random() - 0.5) * 4, 2 + Math.random() * 2.5, 3 + Math.random() * 2), 9)
    }
    puffs.burst(at(cell), 7, 1.6, 0.4, [world.layers[cell.row], '#ffffff'], 0.8)
  }

  function reveal(cell: Cell): void {
    const gem = new Mesh(gemShape, gemMaterial)
    gem.position.copy(at(cell))
    gem.userData.age = 0
    scene.add(gem)
    gems.set(cell, gem)
    counters[found].classList.add('got')
    found++
    emptyDigs = 0
    play('sparkle')
    puffs.burst(at(cell), 12, 2.4, 0.2, [treasure.color, '#ffffff'], 0.9)
    if (found === TREASURES) doneAt = clock + 1.1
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
        el('h2', {}, first ? `You earned: ${rules.rewardName}!` : `You found all the ${treasure.name}!`),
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
      if (hintCell && Math.random() < dt * 8) puffs.burst(at(hintCell).setZ(0.7), 2, 1, 0.16, [treasure.color, '#ffffff'], 0.7)
      for (const gem of gems.values()) {
        gem.userData.age += dt
        gem.rotation.y += dt * 1.5
        gem.scale.setScalar(MathUtils.smoothstep(gem.userData.age, 0, 0.3) * (1 + Math.sin(gem.userData.age * 3) * 0.05))
      }
      buddy.position.y = TOP + Math.abs(Math.sin(clock * 5)) * (found === TREASURES ? 0.5 : 0)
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
