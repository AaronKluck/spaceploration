import { Fog, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { FAR_DIG_LINES } from '../content/farDigLines'
import { DIG_LINES } from '../content/lines'
import type { DigTwist } from '../content/place'
import { later, type Screen } from '../core/engine'
import { quality } from '../core/quality'
import { play } from '../core/sound'
import { isSaying, quiet, say, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { blast, buried, COLS, GAS_DRAIN, hit, melt, reachable, whoosh, type Cell, type Kind } from './digBoard'
import { deal } from './digDeal'
import { DigEffects } from './digEffects'
import { extrasFor } from './digExtras'
import { guestAt } from './digGuests'
import { introduce } from './digLessons'
import { DigPanel } from './digPanel'
import { surroundings, TOP } from './digScenery'
import type { DigSite } from './digSite'
import { DigStage, placeOf } from './digStage'
import { toolsFor, type ToolKind } from './digToolRules'
import { DigTools } from './digTools'
import { BEAT, endTurn, isSwallowed, relight, settle, strike, tapsLeft, type Turn } from './digTurns'

/** After this many tries, one treasure sparkles from the start. */
const HINT_AFTER = 2
/** Seconds from tapping a boom box to the bang, and from one bang to the next box. */
const FUSE = 0.9
const NEXT_FUSE = 0.3
/** Seconds after a tap until the ground does something by itself. */
const TURN_DELAY = 0.22
/** Where something happens after a tap. Everywhere else, he can tap as fast as he likes. */
const MOVING: DigTwist[] = ['sand', 'ooze', 'dark', 'slide', 'lava']
/** Milliseconds a little animal needs for one block. */
const RUN = 80

/** Work out where the treasure is from the lights, and dig it all up before the battery runs out. */
export function digScreen(site: DigSite): Screen {
  const { id, world, ground, level } = site
  const { treasure, twists = [] } = ground
  const has = (twist: DigTwist) => twists.includes(twist)
  const changesByItself = twists.some((twist) => MOVING.includes(twist))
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
  const guest = guestAt(id)
  if (guest) {
    guest.group.position.set(COLS / 2 + 1.1, TOP, 0.2)
    scene.add(guest.group)
  }

  let misses = 0
  const { boards } = level
  /** Which board of this dig he is on. */
  let part = 0
  let round = deal(twists, level)
  let battery = round.battery
  let state: 'digging' | 'moving' | 'won' | 'lost' = 'digging'
  let clock = 0
  /** Boom boxes about to go off, and how many seconds they have left. */
  const fuses = new Map<Cell, number>()
  const told = new Set<Line>()
  let toldAboutRobot = false
  /** The kinds of block he has already tapped. */
  const met = new Set<Kind>()
  /** Seconds until the ground does something after his last tap. He can't tap until then. */
  let turnIn: number | undefined

  const stage = new DigStage(scene, world, treasure, round.dig.board)
  const effects = new DigEffects(scene, buddy)
  const extras = extrasFor(twists, scene)
  const panel = new DigPanel(site)
  const tools = new DigTools(toolsFor(ground, save.earned), scene, { aim: () => sayOnce(DIG_LINES.aim), reach: useTool, done: tellResult })
  if (tools.kinds.length) panel.addButtons(tools.ui)
  showBoard(true)
  showCounts()

  /** Everything around the blocks follows the board. */
  function showBoard(isNew: boolean): void {
    stage.refresh()
    for (const extra of extras) extra.show(round.dig, isNew)
    if (has('slide')) panel.showClock(tapsLeft(round.dig, BEAT), BEAT, 'beat')
    if (has('lava')) panel.showClock(tapsLeft(round.dig, round.dig.tide), round.dig.tide, 'tide')
  }

  function showCounts(): void {
    panel.showFound((part + 1) * round.treasures - buried(round.dig.board).length, boards * round.treasures, boards)
    panel.showBattery(Math.max(0, battery), round.battery)
  }

  function dig(cell: Cell): void {
    if (state !== 'digging' || tools.working || turnIn !== undefined || fuses.has(cell) || cell.sunk) return
    if (battery <= 0) return remindOfRobot()
    if (!reachable(round.dig.board, cell)) return refuse(cell)
    battery--
    met.add(cell.kind)
    dent(cell)
    showCounts()
    if (changesByItself) turnIn = TURN_DELAY
  }

  /** One hit on one block. */
  function dent(cell: Cell): void {
    if (cell.kind === 'boom') lightFuse(cell, FUSE)
    else if (cell.kind === 'burrow' || cell.kind === 'gate') openWith(cell)
    else if (!hit(cell)) crackRock(cell)
    else {
      play('crunch')
      breakBlock(cell)
      if (cell.kind === 'gas') blowDirtBack(cell)
    }
  }

  /** Little animals and gates open more than one block. */
  function openWith(cell: Cell): void {
    const opened = strike(round.dig.board, cell)
    if (cell.kind === 'burrow') return run(opened)
    for (const c of opened) breakBlock(c, 4)
    play('zap')
    sayOnce(DIG_LINES.through)
  }

  /** The animal opens one block after the other. */
  function run(opened: Cell[]): void {
    play('boing')
    sayOnce(FAR_DIG_LINES.ran)
    opened.forEach((c, i) =>
      later(i * RUN, () => {
        if (!stage.isClosed(c)) return
        play('crunch')
        breakBlock(c, 4)
      }),
    )
  }

  /** After every tap, the ground does what it does by itself. */
  function finishTurn(dt: number): void {
    if (turnIn === undefined) return
    turnIn -= dt
    if (turnIn > 0) return
    turnIn = undefined
    showTurn(endTurn(round.dig))
    showBoard(false)
    showCounts()
  }

  function showTurn({ closed, fell, slid, sank }: Turn): void {
    for (const c of closed) stage.refill(c)
    if (closed.length) sayOnce(DIG_LINES.oozed)
    if (fell.length) {
      play('puff')
      for (const c of fell) effects.dust(placeOf(c), 4, world.layers[c.row])
      sayOnce(DIG_LINES.sandFell)
    }
    if (slid) {
      play('drum')
      guest?.cheer()
      sayOnce(FAR_DIG_LINES.slid)
    }
    if (sank.length) {
      play('puff')
      sayOnce(FAR_DIG_LINES.rose)
    }
  }

  /** Too deep to reach yet. This does not use any battery. */
  function refuse(cell: Cell): void {
    play('thunk')
    if (!isSaying(DIG_LINES.buried)) say(DIG_LINES.buried)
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
    effects.glitter(placeOf(cell), treasure.color)
  }

  /** Breaking a gas block is funny, but it costs him. */
  function blowDirtBack(vent: Cell): void {
    battery -= GAS_DRAIN
    play('puff')
    play('boing')
    effects.jet(placeOf(vent))
    for (const cell of whoosh(round.dig.board, vent)) stage.refill(cell)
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
    const { broken, boxes } = blast(round.dig.board, box)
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
    if (cell.kind === 'burrow') return openWith(cell)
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
    settle(round.dig.board)
    relight(round.dig)
    showBoard(false)
    if (kind === 'radar') say(cells.some((c) => c.treasure && !c.open) ? DIG_LINES.radarFound : DIG_LINES.radarNothing)
  }

  /** Without battery he can not dig, but the robot still works. */
  function remindOfRobot(): void {
    tools.nudge('robot')
    if (!isSaying(DIG_LINES.robotLeft)) say(DIG_LINES.robotLeft)
  }

  /** The round ends when nothing is left to find, or to dig with. */
  function checkEnd(): void {
    if (state !== 'digging' || fuses.size || tools.working || turnIn !== undefined) return
    if (!buried(round.dig.board).length) finishBoard()
    else if (isSwallowed(round.dig.board)) lose(FAR_DIG_LINES.swallowed)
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
    site.finish(panel.ui)
  }

  /** The drill gives up, and he gets to see where the treasure was. */
  function lose(why = DIG_LINES.empty): void {
    state = 'lost'
    misses++
    play('whoops')
    effects.fizzle()
    say(why)
    for (const cell of buried(round.dig.board)) if (!cell.sunk) stage.clear(cell)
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
    round = deal(twists, level, misses)
    battery = round.battery
    state = 'digging'
    toldAboutRobot = false
    stage.lay(round.dig.board, true)
    showBoard(true)
    if (misses >= HINT_AFTER) look(buried(round.dig.board)[0])
    showCounts()
  }

  function sayOnce(line: Line): void {
    if (!told.has(line)) say(line)
    told.add(line)
  }

  later(500, () => introduce({ site, stage, tools, met, round: () => round, isDigging: () => state === 'digging' }))

  function puffGas(dt: number): void {
    for (const c of round.dig.board.flat()) if (c.kind === 'gas' && !c.open && Math.random() < dt * 4) effects.wisp(placeOf(c))
  }

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const col = stage.columnAt(ray)
      if (tools.aiming && state === 'digging' && col !== undefined) return tools.use(round.dig.board, col)
      const cell = stage.tapped(ray)
      if (cell && !tools.aiming) dig(cell)
    },
    update(dt) {
      clock += dt
      burnFuses(dt)
      finishTurn(dt)
      tools.update(dt)
      checkEnd()
      puffGas(dt)
      stage.update(dt, (c) => (fuses.has(c) ? 30 : 0))
      for (const c of stage.glowing) if (Math.random() < dt * 4) effects.twinkle(placeOf(c), treasure.color)
      for (const extra of extras) extra.update(dt)
      guest?.update(dt)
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
