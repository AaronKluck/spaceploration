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
import type { DigTwist } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { placeLines } from '../content/script'
import { el, icon } from '../core/dom'
import { later, type Screen } from '../core/engine'
import { quality } from '../core/quality'
import { go } from '../core/router'
import { play } from '../core/sound'
import { quiet, say, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { astronaut } from '../world/props'
import { light, mix, paint } from '../world/paint'
import { sceneIn } from '../world/sky'
import { blast, calmGas, COLS, gasLeft, hit, nearTreasure, newBoard, nextTreasure, reachable, TREASURES, whoosh, type Cell } from './digBoard'
import { crack, makeBlock, rockColor } from './digBlocks'
import { DigEffects } from './digEffects'
import { surroundings, TOP } from './digScenery'

const HINT_AFTER = 9
/** Seconds from tapping a boom box to the bang, and from one bang to the next box. */
const FUSE = 0.9
const NEXT_FUSE = 0.3

/** Tough rock is not here: he hears about it when he first hits it. */
const TWIST_INTROS: [DigTwist, Line][] = [
  ['boom', DIG_LINES.boomBoxes],
  ['gas', DIG_LINES.gas],
]

/** About how many milliseconds it takes to say something. */
const speakingTime = (text: string): number => 1500 + text.length * 75

/** Tap blocks to dig down and find all the treasure. */
export function digScreen(id: PlaceId): Screen {
  const place = places[id]
  const { world, dig: rules } = place
  const { treasure } = rules
  const { scene } = sceneIn(world.sky, 400)
  const camera = new PerspectiveCamera(36, 1, 0.1, 500)
  light(scene, 8, new Vector3(-5, 9, 10))
  if (world.haze) scene.fog = new Fog(world.haze, 30, 200)

  const board = newBoard(rules.twists)
  const gemShape = new IcosahedronGeometry(0.36, 0)
  const gemMaterial = new MeshPhysicalMaterial({ color: treasure.color, emissive: treasure.glow, emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true })
  const blocks = new Map<Cell, Group>()
  const gems = new Map<Cell, Mesh>()
  const at = (c: Cell) => new Vector3(c.col - (COLS - 1) / 2, TOP - 0.5 - c.row, 0)

  function addBlock(cell: Cell): Group {
    blocks.get(cell)?.removeFromParent()
    const block = makeBlock(cell, world.layers[cell.row])
    block.position.copy(at(cell))
    blocks.set(cell, block)
    scene.add(block)
    return block
  }
  board.flat().forEach(addBlock)
  scene.add(surroundings(id, world))
  const buddy = astronaut()
  buddy.scale.setScalar(1.5)
  buddy.position.set(-COLS / 2 - 1.2, TOP, 0.6)
  buddy.rotation.y = 0.5
  scene.add(buddy)

  const effects = new DigEffects(scene, buddy)
  const rockOf = (cell: Cell) => blocks.get(cell)!.children[0] as Mesh<BufferGeometry, Material>

  /** Clues only show on blocks he can reach, so digging uncovers new ones. */
  function showClues(): void {
    for (const cell of blocks.keys()) {
      if (cell.kind === 'boom' || !reachable(board, cell) || !nearTreasure(board, cell)) continue
      // Tough rock keeps more of its own color, so it still looks tough.
      const color = mix(rockColor(cell, world.layers[cell.row]), treasure.clue, cell.kind === 'tough' ? 0.7 : 0.9)
      rockOf(cell).material = paint(color, 'frost')
    }
  }
  showClues()

  let found = 0
  let emptyDigs = 0
  let clock = 0
  let doneAt = Infinity
  let hintCell: Cell | undefined
  let whooshes = 0
  /** Boom boxes about to go off, and how many seconds they have left. */
  const fuses = new Map<Cell, number>()
  const told = new Set<Line>()
  /** The kinds of block he has already tapped. */
  const met = new Set<Cell['kind']>()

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
    if (cell.open || fuses.has(cell) || found === TREASURES) return
    if (!reachable(board, cell)) {
      play('thunk')
      say(DIG_LINES.buried)
      blocks.get(cell)!.userData.wiggle = 0.35
      return
    }
    met.add(cell.kind)
    if (cell.kind === 'boom') return lightFuse(cell, FUSE)
    if (!hit(cell)) return crackRock(cell)
    hintCell = undefined
    play('crunch')
    breakBlock(cell)
    if (cell.kind === 'gas') return blowDirtBack(cell)
    showClues()
    if (cell.treasure) return
    if (++emptyDigs >= HINT_AFTER) {
      emptyDigs = 0
      hintCell = nextTreasure(board)
      say(DIG_LINES.hint)
    }
  }

  /** Takes an opened block away, and shows the treasure if it hid some. */
  function breakBlock(cell: Cell, pieces = 7): void {
    blocks.get(cell)!.removeFromParent()
    effects.throwRocks(at(cell), rockOf(cell).material, pieces)
    effects.dust(at(cell), pieces, world.layers[cell.row])
    if (cell.treasure) reveal(cell)
  }

  function crackRock(cell: Cell): void {
    const block = blocks.get(cell)!
    block.add(crack())
    block.userData.wiggle = 0.25
    play('thunk')
    effects.throwRocks(at(cell), rockOf(cell).material, 4, 0.45)
    sayOnce(DIG_LINES.tough)
  }

  function lightFuse(cell: Cell, seconds: number): void {
    fuses.set(cell, seconds)
    play('beep')
  }

  function burnFuses(dt: number): void {
    for (const [cell, left] of fuses) {
      fuses.set(cell, left - dt)
      if (Math.floor(left / 0.3) !== Math.floor((left - dt) / 0.3)) play('beep')
      if (left <= dt) explode(cell)
    }
  }

  function explode(box: Cell): void {
    const { broken, boxes } = blast(board, box)
    fuses.delete(box)
    hintCell = undefined
    play('boom')
    sayOnce(DIG_LINES.kaboom)
    for (const cell of broken) breakBlock(cell, quality.light ? 2 : 4)
    for (const next of boxes) if (!fuses.has(next)) lightFuse(next, NEXT_FUSE)
    effects.bang(at(box))
    showClues()
  }

  /** Breaking a gas block is funny, but some holes fill up again. */
  function blowDirtBack(vent: Cell): void {
    effects.jet(at(vent))
    play('puff')
    play('boing')
    for (const cell of whoosh(board, vent)) addBlock(cell).userData.grown = 0
    calmGas(board, ++whooshes).forEach(addBlock)
    say(gasLeft(board) ? DIG_LINES.whoosh : DIG_LINES.gasGone)
    showClues()
  }

  function sayOnce(line: Line): void {
    if (!told.has(line)) say(line)
    told.add(line)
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
    effects.glitter(at(cell), treasure.color)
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
    later(speakingTime(rules.steps[i]), () => tellSteps(steps, i + 1))
  }

  /** The welcome, then one line for each twist that needs explaining first. */
  function introduce(): void {
    say(placeLines(id).dig)
    let wait = speakingTime(rules.intro)
    for (const [kind, line] of TWIST_INTROS) {
      if (!rules.twists?.includes(kind)) continue
      later(wait, () => introduceTwist(kind, line))
      wait += speakingTime(line.text)
    }
  }

  /** Explains a twist while its blocks wiggle, unless he already found out by himself. */
  function introduceTwist(kind: DigTwist, line: Line): void {
    if (met.has(kind) || found === TREASURES) return
    say(line)
    for (const [cell, block] of blocks) if (cell.kind === kind) block.userData.wiggle = 0.8
  }
  later(500, introduce)

  function moveBlock(cell: Cell, block: Group, dt: number): void {
    const { wiggle = 0, grown = 1 } = block.userData as { wiggle?: number; grown?: number }
    block.rotation.z = Math.sin(wiggle * 50) * wiggle * 0.25
    block.userData.wiggle = Math.max(0, wiggle - dt)
    block.userData.grown = Math.min(1, grown + dt * 4)
    const pulse = fuses.has(cell) ? Math.sin(clock * 30) * 0.08 : cell === hintCell ? Math.sin(clock * 7) * 0.06 : 0
    block.scale.setScalar(block.userData.grown * (1 + pulse))
    if (cell.kind === 'gas' && !cell.open && Math.random() < dt * 4) effects.wisp(at(cell))
  }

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
      for (const [cell, block] of blocks) moveBlock(cell, block, dt)
      if (hintCell && Math.random() < dt * 8) effects.twinkle(at(hintCell), treasure.color)
      for (const gem of gems.values()) {
        gem.userData.age += dt
        gem.rotation.y += dt * 1.5
        gem.scale.setScalar(MathUtils.smoothstep(gem.userData.age, 0, 0.3) * (1 + Math.sin(gem.userData.age * 3) * 0.05))
      }
      burnFuses(dt)
      effects.update(dt, found === TREASURES ? Math.abs(Math.sin(clock * 5)) * 0.5 : 0)
      if (clock > doneAt) celebrate()
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(8.2 / (2 * half), (COLS + 1.4) / (2 * half * camera.aspect))
      camera.position.set(effects.shake(), 0.5 + effects.shake(), distance)
      camera.lookAt(0, -0.15, 0)
    },
    dispose: quiet,
  }
}
