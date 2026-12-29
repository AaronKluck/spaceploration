import { MathUtils } from 'three'
import { el, icon } from '../core/dom'
import { calm, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import { hush, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { DUCK_LINES as LINES } from './duckLines'
import { DuckPanel } from './duckPanel'
import { DuckStage } from './duckStage'
import { insideAt, LAST_SECONDS, ownFall, seenClock, seenStep } from './falling'

/** The ship flies close, the duck falls as the ship sees it, back again and into its camera, its own way down, inside, why it gets pulled, and pulled long. */
const PARTS = ['close', 'drop', 'rewind', 'ride', 'inside', 'why', 'noodle', 'end'] as const
export type Part = (typeof PARTS)[number]

interface Story {
  /** In seconds. The next part comes by itself, unless it waits for him. */
  long: number
  /** What is said, and when. */
  lines: [at: number, line: Line][]
  begin?(): void
  /** `t` is in seconds, and `part` goes from 0 to 1. */
  update(t: number, part: number, dt: number): void
}

/** Where the ship stops, where the duck starts, and where its own film starts. */
const [SHIP_AT, DUCK_AT, FILM_FROM] = [6.2, 4.7, 7]
/** How much slower than real everything inside is, and how many of the last seconds we see from beside the duck. */
const [SLOW, BESIDE] = [0.5, 6.4]
/** We look this many degrees lower to see the hole below the duck. */
const LOWER = 26
/** How long the arrows are near the middle. */
const PULLS = { head: 0.45, feet: 1.4 }

const { clamp, lerp, smoothstep } = MathUtils

/** How much slower its clock seems than at the start. 1 is not slower. */
const slowed = (r: number): number => Math.min(1, seenClock(r) / seenClock(DUCK_AT))

/** A rubber duck falls into the black hole. First as the ship sees it, and then as the duck does. */
export function duckFall(done: () => void, first: Part = 'close'): Screen {
  const stage = new DuckStage()
  const panel = new DuckPanel(() => begin('drop'), el('button', { class: 'round top-left', label: 'Back', onclick: done }, icon('back')))
  let name: Part = first
  let time = 0
  let nextLine = 0
  let duckAt = DUCK_AT
  let shipTime = 0
  let duckTime = 0

  /** The last seconds, on the map and as a number. Returns how far the duck is from the middle. */
  function countDown(left: number, isStopped = false): number {
    const r = insideAt(left)
    panel.map(r)
    panel.seconds(left, isStopped)
    return r
  }

  const story: Record<Part, Story> = {
    close: {
      long: Infinity,
      lines: [[0.8, LINES.close], [8, LINES.duck]],
      update(t) {
        const way = smoothstep(t, 0, 9)
        const sway = calm.matches ? 0 : Math.sin(t * 0.7) * 0.05 * way
        stage.look(lerp(30, SHIP_AT, way) + sway, 50, -3 * way)
        stage.placeShip(1 - way)
        rumble(0.35 * Math.sin(Math.PI * Math.min(1, t / 9)))
        if (t > 9) panel.canDrop(true)
      },
    },
    drop: {
      long: 25.8,
      lines: [[1, LINES.clocks], [10.4, LINES.still], [15, LINES.dark], [20.8, LINES.where], [23.4, LINES.camera]],
      begin() {
        duckAt = DUCK_AT
        shipTime = duckTime = 0.1
        play('pop')
      },
      update(t, _, dt) {
        duckAt = seenStep(duckAt, dt * 1.6 * smoothstep(t, 1, 2.5))
        shipTime += dt * 0.4
        duckTime += dt * 0.4 * slowed(duckAt)
        stage.look(SHIP_AT, lerp(50, 38, smoothstep(t, 3, 12)), -3 * (1 - smoothstep(t, 0, 4)))
        stage.placeShip()
        stage.placeDuck(duckAt, slowed(duckAt), smoothstep(t, 0, 1.1))
        stage.duck.group.rotateY(Math.sin(duckTime * 9) * 0.35)
        stage.duck.clock(duckTime)
        panel.clocks(shipTime, duckTime)
      },
    },
    rewind: {
      long: 4.4,
      lines: [],
      begin: () => play('robot'),
      update(t, _, dt) {
        const back = smoothstep(t, 0, 1.5)
        const r = lerp(duckAt, DUCK_AT - 0.4, back)
        duckTime -= dt * 2 * (1 - back)
        stage.look(SHIP_AT, lerp(38, 50, back))
        stage.placeDuck(r, slowed(r))
        stage.duck.clock(duckTime)
        stage.lookIntoLens(smoothstep(t, 1.2, 2.2), smoothstep(t, 1.7, 4.3))
      },
    },
    ride: {
      long: 24,
      lines: [[0.6, LINES.math], [10.6, LINES.arcs], [19.6, LINES.edge]],
      update(t, part) {
        const r = ownFall(FILM_FROM, part)
        stage.look(r, 72, lerp(4, 46, smoothstep(part, 0.25, 1)))
        stage.placeFilm(t)
        panel.map(r)
        rumble(0.12 + part * 0.25)
      },
    },
    inside: {
      long: (LAST_SECONDS - BESIDE) / SLOW,
      lines: [[0.3, LINES.inside], [8.2, LINES.back]],
      begin: () => play('ping'),
      update(t) {
        stage.look(countDown(LAST_SECONDS - t * SLOW), 72, 46 + 60 * smoothstep(t, 6.8, 9.8))
        stage.placeFilm(t)
        rumble(0.15)
      },
    },
    why: {
      // The duck has turned back and forth four times by then, so it does not jump.
      long: 31.4,
      lines: [[0.3, LINES.stop], [5, LINES.closer], [10.6, LINES.earth], [20.8, LINES.steep]],
      begin: () => play('thunk'),
      update(t, _, dt) {
        stage.look(countDown(BESIDE, true), 60, 90 - LOWER * smoothstep(t, 20.5, 23))
        stage.placeNoodle(0, 0, t)
        // Earth comes closer and pulls harder, but almost the same on its head and its feet.
        const near = smoothstep(t, 5, 10) * (1 - smoothstep(t, 20.5, 22.5))
        const steep = smoothstep(t, 22, 29)
        stage.pulls.update(dt, near, 0.5 * near + PULLS.head * steep, 0.55 * near + PULLS.feet * steep ** 2)
      },
    },
    noodle: {
      long: BESIDE / SLOW,
      lines: [[0.4, LINES.noodle], [9.8, LINES.spaghetti]],
      begin: () => play('boing'),
      update(t, part, dt) {
        const arrows = 1 - smoothstep(t, 0, 2)
        stage.look(Math.max(0.03, countDown(BESIDE - t * SLOW)), 60, 90 - LOWER * (1 - smoothstep(t, 0, 5)))
        stage.pulls.update(dt, 0, PULLS.head * arrows, PULLS.feet * arrows)
        stage.noodle.clock(t * 0.2)
        stage.placeNoodle(7 * clamp((part - 0.08) / 0.8, 0, 1) ** 1.7, clamp((part - 0.86) / 0.14, 0, 1) ** 2, t)
        stage.hole.shine(1 - smoothstep(part, 0.93, 1))
        rumble(0.2 * (1 - part))
      },
    },
    end: {
      long: Infinity,
      lines: [[1, LINES.middle], [9, LINES.box]],
      begin() {
        stage.hole.shine(0)
        rumble(0)
      },
      update(t, _, dt) {
        stage.look(SHIP_AT, 50)
        if (t > 5.5 && t - dt <= 5.5) panel.end(el('h2', {}, 'What is in the middle?'), el('p', {}, 'Nobody knows yet!'), el('button', { class: 'big go', onclick: done }, 'Done'))
      },
    },
  }

  function begin(part: Part): void {
    name = part
    time = nextLine = 0
    panel.show(part)
    panel.canDrop(false)
    quiet()
    const isFilm = part === 'ride' || part === 'inside'
    const isBeside = part === 'why' || part === 'noodle'
    stage.hole.shine(1)
    stage.hole.fall = isFilm || isBeside ? 1 : 0
    stage.ship.group.visible = part === 'close' || part === 'drop'
    stage.duck.group.visible = part === 'drop' || part === 'rewind'
    stage.film.visible = isFilm
    stage.noodle.group.visible = stage.pulls.group.visible = isBeside
    story[part].begin?.()
  }

  function speakUp({ lines }: Story): void {
    if (time < (lines[nextLine]?.[0] ?? Infinity)) return
    const [, line] = lines[nextLine++]
    say(line)
    if (line.by) stage.ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  begin(first)
  return {
    scene: stage.scene,
    camera: stage.camera,
    ui: panel.ui,
    update(dt) {
      time += dt
      const now = story[name]
      now.update(time, Math.min(1, time / now.long), dt)
      speakUp(now)
      stage.update(dt, name === 'close' ? clamp(1 - time / 9, 0, 1) : 0)
      if (time >= now.long) begin(PARTS[PARTS.indexOf(name) + 1])
    },
    dispose() {
      rumble(0)
      hush()
      quiet()
      stage.hole.dispose()
    },
  }
}
