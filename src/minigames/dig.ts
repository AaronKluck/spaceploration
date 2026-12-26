import { Fog, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { DIG_LINES } from '../content/lines'
import type { DigRules, Place } from '../content/place'
import { jumpsFromEarth } from '../content/places'
import { later, type Screen } from '../core/engine'
import { quality } from '../core/quality'
import { play } from '../core/sound'
import { isShowing, quiet, say, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { blast, buried, COLS, GAS_DRAIN, hit, melt, reachable, whoosh, type Cell } from './digBoard'
import { deal, levelAt } from './digDeal'
import { DigEffects } from './digEffects'
import { introduce } from './digLessons'
import { DigPanel } from './digPanel'
import { surroundings, TOP } from './digScenery'
import { DigStage, placeOf } from './digStage'
import { toolsFor, type ToolKind } from './digToolRules'
import { DigTools } from './digTools'
import { givePrize } from './prize'

/** After this many tries, one treasure sparkles from the start. */
const HINT_AFTER = 2
/** Seconds from tapping a boom box to the bang, and from one bang to the next box. */
const FUSE = 0.9
const NEXT_FUSE = 0.3

/** Work out where the treasure is from the lights, and dig it all up before the battery runs out. */
export function digScreen(place: Place, rules: DigRules): Screen {
  const { id, world } = place
  const { scene } = sceneIn(world.sky, 400)
  const camera = new PerspectiveCamera(36, 1, 0.1, 500)
  const sun = light(scene, 8, new Vector3(-5, 9, 10))
  sun.shadow.autoUpdate = false
  if (world.haze) scene.fog = new Fog(world.haze, 30, 200)
  scene.add(surroundings(id, world))
  const buddy = explorer(world.explorer)
  buddy.scale.setScalar(1.5)
  buddy.position.set(-COLS / 2 - 1.2, TOP, 0.6)
  buddy.rotation.y = 0.5
  scene.add(buddy)

  let misses = 0
  const jumps = jumpsFromEarth(id)
  const { boards } = levelAt(jumps)
  /** Which board of this dig he is on. */
  let part = 0
  let round = deal(rules.twists, jumps)
  let battery = round.battery
  let state: 'digging' | 'moving' | 'won' | 'lost' = 'digging'
  let clock = 0
  /** Boom boxes about to go off, and how many seconds they have left. */
  const fuses = new Map<Cell, number>()
  const told = new Set<Line>()
  let toldAboutRobot = false
  /** The kinds of block he has already tapped. */
  const met = new Set<Cell['kind']>()

  const stage = new DigStage(scene, world, rules.treasure, round.board)
  const effects = new DigEffects(scene, buddy)
  const panel = new DigPanel(place, rules)
  const tools = new DigTools(toolsFor(rules, save.earned), scene, { aim: () => sayOnce(DIG_LINES.aim), reach: useTool, done: tellResult })
  if (tools.kinds.length) panel.addButtons(tools.ui)
  showCounts()

  function showCounts(): void {
    panel.showFound((part + 1) * round.treasures - buried(round.board).length, boards * round.treasures, boards)
    panel.showBattery(Math.max(0, battery), round.battery)
  }

  function dig(cell: Cell): void {
    if (state !== 'digging' || tools.working || fuses.has(cell)) return
    if (battery <= 0) return remindOfRobot()
    if (!reachable(round.board, cell)) return refuse(cell)
    battery--
    met.add(cell.kind)
    if (cell.kind === 'boom') lightFuse(cell, FUSE)
    else if (!hit(cell)) crackRock(cell)
    else {
      play('crunch')
      breakBlock(cell)
      if (cell.kind === 'gas') blowDirtBack(cell)
    }
    showCounts()
  }

  /** Too deep to reach yet. This does not use any battery. */
  function refuse(cell: Cell): void {
    play('thunk')
    if (!isShowing(DIG_LINES.buried)) say(DIG_LINES.buried)
    stage.wiggle([cell], 0.35)
  }

  function crackRock(cell: Cell): void {
    play('thunk')
    stage.crack(cell)
    effects.throwRocks(placeOf(cell), stage.colorOf(cell), 4, 0.45)
    sayOnce(DIG_LINES.tough)
  }

  /** Takes an opened block away, with a sparkle if it hid treasure. */
  function breakBlock(cell: Cell, pieces = 7): void {
    effects.throwRocks(placeOf(cell), stage.clear(cell), pieces)
    effects.dust(placeOf(cell), pieces, world.layers[cell.row])
    if (!cell.treasure) return
    play('sparkle')
    effects.glitter(placeOf(cell), rules.treasure.color)
  }

  /** Breaking a gas block is funny, but it costs him. */
  function blowDirtBack(vent: Cell): void {
    battery -= GAS_DRAIN
    play('puff')
    play('boing')
    effects.jet(placeOf(vent))
    for (const cell of whoosh(round.board, vent)) stage.refill(cell)
    say(DIG_LINES.whoosh)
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
    const { broken, boxes } = blast(round.board, box)
    fuses.delete(box)
    play('boom')
    sayOnce(DIG_LINES.kaboom)
    for (const cell of broken) breakBlock(cell, quality.light ? 2 : 4)
    for (const next of boxes) if (!fuses.has(next)) lightFuse(next, NEXT_FUSE)
    effects.bang(placeOf(box))
    showCounts()
  }

  /** The radar shows what is in a block. The robot melts right through it. */
  function useTool(kind: ToolKind, cell: Cell): void {
    if (cell.open) return
    if (kind === 'radar') return look(cell)
    if (cell.kind === 'boom') return explode(cell)
    melt(cell)
    play('puff')
    breakBlock(cell, 3)
    effects.steam(placeOf(cell))
    showCounts()
  }

  function look(cell: Cell): void {
    const isNew = !cell.looked
    cell.looked = true
    if (!isNew || !cell.treasure) return
    play('ping')
    stage.glow(cell)
  }

  function tellResult(kind: ToolKind, cells: Cell[]): void {
    if (kind === 'radar') say(cells.some((c) => c.treasure && !c.open) ? DIG_LINES.radarFound : DIG_LINES.radarNothing)
  }

  /** Without battery he can not dig, but the robot still works. */
  function remindOfRobot(): void {
    tools.nudge('robot')
    if (!isShowing(DIG_LINES.robotLeft)) say(DIG_LINES.robotLeft)
  }

  /** The round ends when nothing is left to find, or to dig with. */
  function checkEnd(): void {
    if (state !== 'digging' || fuses.size || tools.working) return
    if (!buried(round.board).length) finishBoard()
    else if (battery <= 0 && !tools.has('robot')) lose()
    else if (battery <= 0 && !toldAboutRobot) {
      toldAboutRobot = true
      remindOfRobot()
    }
  }

  function finishBoard(): void {
    if (part + 1 === boards) return win()
    state = 'moving'
    later(1300, goDeeper)
  }

  /** The next part of a big dig. */
  function goDeeper(): void {
    part++
    nextBoard()
    say(DIG_LINES.deeper)
  }

  function win(): void {
    state = 'won'
    later(1100, celebrate)
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, place, rules, `You found all the ${rules.treasure.name}!`)
  }

  /** The drill gives up, and he gets to see where the treasure was. */
  function lose(): void {
    state = 'lost'
    misses++
    play('whoops')
    effects.fizzle()
    say(DIG_LINES.empty)
    for (const cell of buried(round.board)) stage.clear(cell)
    later(1200, () => panel.offerRetry(startOver))
  }

  /** Back to the first part, with every tool, and more battery than last time. */
  function startOver(): void {
    part = 0
    effects.fainted = false
    tools.giveBack()
    quiet()
    nextBoard()
    if (misses >= HINT_AFTER) say(DIG_LINES.hint)
  }

  function nextBoard(): void {
    round = deal(rules.twists, jumps, misses)
    battery = round.battery
    state = 'digging'
    toldAboutRobot = false
    stage.lay(round.board, true)
    if (misses >= HINT_AFTER) look(buried(round.board)[0])
    showCounts()
  }

  function sayOnce(line: Line): void {
    if (!told.has(line)) say(line)
    told.add(line)
  }

  later(500, () => introduce({ place, rules, stage, tools, met, round: () => round, isDigging: () => state === 'digging' }))

  function puffGas(dt: number): void {
    for (const c of round.board.flat()) if (c.kind === 'gas' && !c.open && Math.random() < dt * 4) effects.wisp(placeOf(c))
  }

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const col = stage.columnAt(ray)
      if (tools.aiming && state === 'digging' && col !== undefined) return tools.use(round.board, col)
      const cell = stage.tapped(ray)
      if (cell && !tools.aiming) dig(cell)
    },
    update(dt) {
      clock += dt
      burnFuses(dt)
      tools.update(dt)
      checkEnd()
      puffGas(dt)
      stage.update(dt, (c) => (fuses.has(c) ? 30 : 0))
      for (const c of stage.glowing) if (Math.random() < dt * 4) effects.twinkle(placeOf(c), rules.treasure.color)
      effects.update(dt, state === 'won' ? Math.abs(Math.sin(clock * 5)) * 0.5 : 0)
      if (stage.moving || effects.moving) sun.shadow.needsUpdate = true
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(8.2 / (2 * half), (COLS + 1.4) / (2 * half * camera.aspect))
      camera.position.set(effects.shake(), 0.5 + effects.shake(), distance)
      camera.lookAt(0, -0.15, 0)
    },
    dispose: quiet,
  }
}
