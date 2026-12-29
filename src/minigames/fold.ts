import { PerspectiveCamera, Vector3 } from 'three'
import { FOLD_LINES } from '../content/lines'
import type { FoldRules, Sight, SpaceMap } from '../content/place'
import { puzzleLines } from '../content/script'
import { calm, later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { fitSheet } from './foldCamera'
import { deal, draft, showsHint, type Deal } from './foldDeal'
import { FoldGate } from './foldGate'
import { FoldPanel } from './foldPanel'
import { fold, greenFolds, isSolved, linedUp, meetings, sameCrease, TRIES, trouble, type Crease, type Sheet } from './foldRules'
import { FoldStage } from './foldStage'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

const SPARKS = ['#ffe9a0', '#ffffff', '#8ff0ff']
/** How long he sees the stars behind the gate. */
const LOOK = 5200
/** Up to this many stars, a green line shows when a fold lines stars up. */
const ROWS_UNTIL = 2

/** Fold a sheet of space until all the stars of each color touch. Every finished sheet lights up more of the giant gate. */
export function foldScreen(place: Sight, rules: FoldRules, stars: number): Screen {
  const maps = rules.levels[stars - 1]
  const { id } = place
  const { scene } = sceneIn('space', 250)
  light(scene, 12, new Vector3(-6, 9, 9)).castShadow = false
  const camera = new PerspectiveCamera(30, 1, 0.1, 400)
  const gate = new FoldGate()
  const stage = new FoldStage(scene, stars <= ROWS_UNTIL)
  const puffs = new Puffs(90)
  scene.add(gate.body, puffs.mesh)
  const panel = new FoldPanel(place, pressFold, () => openAgain())

  /** How many maps he had won when he came in. In a long run, he goes on where he left. */
  const start = runAt(id, stars)
  let done = start
  /** How often he lost each map. */
  const losses = maps.map(() => 0)
  let round = deal(maps[done])
  /** The next maps are made a bit at a time while he thinks, because the tricky ones are hard to find. */
  const ready = new Map<SpaceMap, Deal>()
  let used = 0
  /** The sheet after every fold of this try, and the folds. */
  let sheets: Sheet[] = [round.sheet]
  let folds: Crease[] = []
  let chosen: Crease | undefined
  let state: 'choosing' | 'folding' | 'over' = 'choosing'
  const heard = new Set<Line>()
  begin()

  /** A new map. */
  function begin(): void {
    used = 0
    stage.lay(round.sheet, true)
    gate.light(done / maps.length)
    panel.showMaps(done, maps.length)
    gate.fit(maps[done].size)
    fitSheet(camera, maps[done].size)
    startTry()
  }

  function startTry(): void {
    sheets = [round.sheet]
    folds = []
    panel.showTries(TRIES - used)
    letHimChoose()
  }

  function letHimChoose(): void {
    state = 'choosing'
    chosen = undefined
    stage.open = true
    stage.glow(!folds.length && showsHint(losses[done], used) ? round.answer[0] : undefined)
    showButtons()
  }

  function showButtons(): void {
    panel.showFolds(round.folds - folds.length, round.folds)
    panel.ready(state === 'choosing' && !!chosen, state === 'choosing' && folds.length > 0)
  }

  /** Looking is free. Only the button folds. */
  function choose(crease: Crease): void {
    if (state !== 'choosing') return
    if (chosen && sameCrease(chosen, crease)) return
    chosen = crease
    play('tap')
    stage.choose(crease)
    showButtons()
    if (isFirstTime()) teach(lessonFor(crease))
  }

  /** What to say about the line he picked. */
  function lessonFor(crease: Crease): Line {
    const sheet = sheets.at(-1)!
    if (meetings(sheet, crease).length) return FOLD_LINES.press
    return linedUp(sheet, crease).length ? FOLD_LINES.row : FOLD_LINES.two
  }

  // ---------- A fold ----------

  function pressFold(): void {
    if (state !== 'choosing' || !chosen) return
    state = 'folding'
    const crease = chosen
    const before = sheets.at(-1)!
    const after = fold(before, crease)
    stage.open = false
    folds.push(crease)
    sheets.push(after)
    showButtons()
    play('go')
    stage.flip(crease, () => land(before, after))
  }

  function land(before: Sheet, after: Sheet): void {
    stage.lay(after)
    play('thunk')
    const bad = trouble(after)
    if (bad.length) return goWrong(after)
    if (after.stars.length < before.stars.length) {
      play('sparkle')
      for (const star of after.stars.filter((s) => s.count > 1)) sparkle(star, 8)
    }
    if (isSolved(after)) return later(500, win)
    if (folds.length === round.folds) return later(700, () => miss(wasStuck() ? FOLD_LINES.closer : FOLD_LINES.out))
    letHimChoose()
  }

  function goWrong(after: Sheet): void {
    const bad = trouble(after)
    const isHole = bad.some((cell) => after.holes.some((hole) => hole.col === cell.col && hole.row === cell.row))
    stage.swallow(isHole ? bad : [])
    play(isHole ? 'puff' : 'boom')
    if (!isHole) for (const cell of bad) sparkle(cell, 14)
    later(isHole ? 900 : 700, () => miss(isHole ? FOLD_LINES.gulp : FOLD_LINES.zap))
  }

  const sparkle = (cell: { col: number; row: number }, count: number): void => puffs.burst(stage.spotOf(cell), count, 2.2, 0.16, SPARKS, 0.8)

  /** This try is over. The sheet springs open again. */
  function miss(why: Line): void {
    state = 'over'
    used++
    if (used === TRIES) return lose()
    remind(why, why === FOLD_LINES.closer ? why : FOLD_LINES.again)
    unfold(startTry)
  }

  /** He wants to start over. That costs a try too, or he could just press everything. */
  function openAgain(): void {
    if (state !== 'choosing' || !folds.length) return
    stage.open = false
    showButtons()
    miss(wasStuck() ? FOLD_LINES.closer : FOLD_LINES.again)
  }

  /** Did he get to a sheet where nothing is green, with a fold to spare to change that? With three stars, he has to find that out himself. */
  const wasStuck = (): boolean => stars === 2 && sheets.some((sheet, i) => round.folds - i > 1 && !greenFolds(sheet).length)

  /** Every fold opens again, the last one first. */
  function unfold(end: () => void): void {
    stage.open = false
    showButtons()
    play('boing')
    const next = (): void => {
      const crease = folds.pop()
      if (!crease) return end()
      sheets.pop()
      stage.unflip(sheets.at(-1)!, crease, next)
    }
    next()
  }

  // ---------- How it ended ----------

  function win(): void {
    state = 'over'
    done++
    for (const star of sheets.at(-1)!.stars) sparkle(star, 16)
    gate.light(done / maps.length)
    panel.showMaps(done, maps.length)
    play('fanfare')
    if (done === maps.length) return later(1500, openGate)
    // Not after the last one: if he leaves before the prize, that one is still waiting for him.
    keepRun(id, stars, done)
    if (isLast()) say(FOLD_LINES.last)
    else remind(FOLD_LINES.next, FOLD_LINES.onward)
    later(3600, nextMap)
  }

  /** The hardest map of a long run. */
  const isLast = (): boolean => stars > 1 && done === maps.length - 1

  /** For a moment he sees somewhere far away. Then the gate closes, and the prize is his. */
  function openGate(): void {
    panel.hideTools()
    stage.board.visible = false
    gate.isOpen = true
    play('boom')
    say(FOLD_LINES.open)
    later(700, () => play('hum'))
    later(LOOK, () => {
      gate.isOpen = false
      play('puff')
    })
    later(LOOK + 900, () => givePrize(panel.ui, place, rules, 'You opened the gate!', stars))
  }

  /** The gate loses some light in a long run, he sees a way that works, and then he gets a new map. */
  function lose(): void {
    losses[done]++
    const goesBack = stars > 1 && done > 0
    play('whoops')
    panel.showTries(0)
    if (goesBack) say(FOLD_LINES.backOne)
    else remind(FOLD_LINES.lost, FOLD_LINES.short)
    if (goesBack) keepRun(id, stars, done - 1)
    unfold(() => later(900, () => showAnswer(round.answer, () => later(1200, () => panel.offerRetry(() => startOver(goesBack))))))
  }

  function showAnswer([crease, ...rest]: Crease[], end: () => void, sheet = round.sheet): void {
    if (!crease) return end()
    stage.choose(crease)
    later(1300, () => {
      play('go')
      stage.flip(crease, () => {
        const after = fold(sheet, crease)
        stage.lay(after)
        play('sparkle')
        showAnswer(rest, end, after)
      })
    })
  }

  function startOver(goesBack: boolean): void {
    if (goesBack) done--
    nextMap()
    if (showsHint(losses[done], 0)) say(FOLD_LINES.glow)
  }

  function nextMap(): void {
    const map = maps[done]
    round = ready.get(map) ?? deal(map)
    ready.delete(map)
    begin()
    explainNew()
  }

  /** Says it in full once. After that, the short way will do, because the runs for more stars are long. */
  function remind(line: Line, short: Line): void {
    say(heard.has(line) ? short : line)
    heard.add(line)
  }

  // ---------- The first time ----------

  const isFirstTime = (): boolean => stars === 1 && !save.earned.includes(rules.reward)

  /** The welcome. The first time here, it also explains the lines, one thing at a time. */
  function introduce(): void {
    if (stars > 1) return isLast() ? say(FOLD_LINES.last) : say(stars === 2 ? FOLD_LINES.holes : FOLD_LINES.blue)
    say(puzzleLines(place)!.intro)
    if (isFirstTime()) later(speakingTime(rules.intro), () => chosen || folds.length || teach(FOLD_LINES.pick))
  }

  /** What is new on this map. */
  function explainNew(): void {
    const [map, before] = [maps[done], maps[Math.max(0, done - 1)]]
    if (map.folds > before.folds) later(600, () => teach(FOLD_LINES.green))
    else if (before.gentle && !map.gentle) later(600, () => teach(FOLD_LINES.plan))
    else if (stars === 1 && map.gold > before.gold) later(600, () => teach(FOLD_LINES.more))
  }

  /** Explains one thing, once. */
  function teach(line: Line): void {
    if (state !== 'choosing' || heard.has(line)) return
    heard.add(line)
    say(line)
  }
  later(500, introduce)

  /** Looks for the next map for a few thousandths of a second. */
  function prepare(): void {
    const next = [maps[done + 1], maps[done], maps[done - 1]].find((map) => map && !ready.has(map))
    if (!next || stage.isMoving) return
    const until = performance.now() + 4
    while (performance.now() < until) {
      const made = draft(next)
      if (made) return void ready.set(next, made)
    }
  }

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const crease = stage.tapped(ray)
      if (crease) choose(crease)
    },
    update(dt) {
      stage.update(dt)
      gate.update(calm.matches ? dt * 0.3 : dt)
      puffs.update(dt)
      prepare()
    },
    resize: () => fitSheet(camera, maps[Math.min(done, maps.length - 1)].size),
    dispose: quiet,
  }
}
