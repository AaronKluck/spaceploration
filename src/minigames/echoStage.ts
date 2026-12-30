import { Group, HemisphereLight, MathUtils, Plane, Vector3, type Mesh, type Object3D, type Raycaster, type Sprite } from 'three'
import { calm } from '../core/engine'
import { note, play, soundTime } from '../core/sound'
import { BlackHole } from '../galaxy/blackHole'
import { WarpShip } from '../galaxy/warpShip'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { isOpen, meant, standing, type Board, type Trail } from './echoBoard'
import { crystalModel, floorTile, gateModel, ghostModel, goodMark, joint, plateModel, ringMark, showNumber, TOP, trailDot, type Glowing } from './echoModels'
import { EchoView, GAP } from './echoView'
import { beam } from './lavaModels'

/** Seconds for one step. */
const STEP = 0.34
const FLOOR = new Plane(new Vector3(0, 1, 0), -TOP)
const SPARKS = ['#ffffff', '#ffe14a', '#8df0ff', '#ff8fd0']
/** Every tile has its own note, so his echo plays his own tune again, a few steps later. */
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880]

/** What he can see before he takes a step. */
export interface Hints {
  moves: number[]
  good?: number
  /** For every gate that an echo will open: in how many steps. */
  counts: Map<number, number>
}

/** Somebody who walks over the tiles: he, or one of his echoes. */
interface Walker {
  model: Group
  from: Vector3
  to: Vector3
  turn: number
}

interface Lamp extends Glowing {
  at: number
  isGate: boolean
  power: number
  count?: Sprite
}

/** The station in front of the black hole, and everybody on it. */
export class EchoStage {
  readonly scene = sceneIn('space', 95).scene
  readonly view = new EchoView()
  readonly ship = new WarpShip()
  private readonly hole = new BlackHole(1)
  private readonly station = new Group()
  private readonly him: Walker = walker(explorer())
  private echoes: Walker[] = []
  private readonly dots = Array.from({ length: 12 }, trailDot)
  private readonly rings = Array.from({ length: 4 }, ringMark)
  private readonly good = goodMark()
  private readonly puffs = new Puffs(90)
  private readonly beam = beam()
  private readonly crystal = crystalModel()
  private tiles: Mesh[] = []
  private joints: { mesh: Mesh; a: number; b: number }[] = []
  private lamps: Lamp[] = []
  private board!: Board
  private trail!: Trail
  private hints: Hints = { moves: [], counts: new Map() }
  /** How far the step has come, from 0 to 1. */
  private t = 1
  private then?: () => void
  private time = 0
  private dancing = 0
  private lift = 0
  private isLifting = false

  constructor() {
    light(this.scene, 7, new Vector3(-4, 9, 5)).color.set('#ffe2c0')
    this.scene.add(new HemisphereLight('#a9b4ff', '#ff8a3c', 1.1), this.hole.mesh, this.station, this.him.model, this.crystal, this.ship.group, this.puffs.mesh, this.beam, ...this.dots, ...this.rings, this.good)
  }

  lay(board: Board, trail: Trail): void {
    this.board = board
    this.view.lay(board)
    this.station.clear()
    this.tiles = board.tiles.map(floorTile)
    this.joints = board.next.flatMap((all, a) => all.filter((b) => b > a).map((b) => ({ mesh: joint(), a, b })))
    this.lamps = board.tiles.flatMap(({ kind, color = 0 }, at): Lamp[] => {
      if (kind === 'plate') return [{ ...plateModel(color), at, isGate: false, power: 0 }]
      return kind === 'door' ? [{ ...gateModel(color), at, isGate: true, power: 0 }] : []
    })
    this.station.add(...this.tiles, ...this.joints.map(({ mesh }) => mesh), ...this.lamps.map(({ group }) => group))
    for (const { model } of this.echoes) model.removeFromParent()
    this.echoes = board.late.map(() => walker(ghostModel()))
    this.scene.add(...this.echoes.map(({ model }) => model))
    this.reset(trail)
  }

  /** He is back at the start, and his echoes with him. */
  reset(trail: Trail): void {
    this.trail = trail
    this.t = 1
    this.then = undefined
    this.isLifting = false
    this.lift = this.dancing = 0
    this.crystal.visible = true
    for (const one of [this.him, ...this.echoes]) one.turn = 0
    this.show({ moves: [], counts: new Map() })
    this.view.turn()
    this.place()
  }

  show(hints: Hints): void {
    this.hints = hints
    this.rings.forEach((ring, i) => this.put(ring, hints.moves[i]))
    this.put(this.good, hints.good)
    for (const { at, count } of this.lamps) if (count) showNumber(count, hints.counts.get(at))
  }

  private put(mark: Object3D, at: number | undefined): void {
    mark.visible = at !== undefined
    if (at !== undefined) this.view.spot(at, this.markAt(at), mark.position)
  }

  private markAt = (at: number): number => (this.board.tiles[at].kind === 'plate' ? TOP + 0.13 : TOP + 0.02)

  /** The tile next to him that he taps, or that is on the way to where he taps. He can also tap the gate or the crystal on it, so a bit above counts, too. */
  pick(ray: Raycaster): number | undefined {
    const hit = ray.intersectObjects(this.lamps.map(({ group }) => group), true)[0]?.object
    const tall = hit && this.lamps.find(({ group }) => isInside(hit, group))?.at
    return meant(this.board, this.trail[0], this.tileAt(ray), tall)
  }

  private tileAt(ray: Raycaster): number | undefined {
    const p = ray.ray.intersectPlane(FLOOR, new Vector3())
    if (!p) return undefined
    const far = this.tiles.map((_, i) => p.distanceTo(this.view.spot(i, TOP)))
    const best = far.indexOf(Math.min(...far))
    return far[best] < GAP * 0.7 ? best : undefined
  }

  // ---------- What happens ----------

  /** Everybody takes one step at the same time. */
  step(trail: Trail, then: () => void): void {
    const walkers = [this.him, ...this.echoes]
    const [before, now] = [this.trail, trail].map((one) => standing(this.board, one))
    walkers.forEach((one, i) => {
      this.view.spot(before[i], this.highAt(before[i]), one.from)
      this.view.spot(now[i], this.highAt(now[i]), one.to)
      if (before[i] !== now[i]) one.turn = Math.atan2(one.to.x - one.from.x, one.to.z - one.from.z)
    })
    now.forEach((at, i) => before[i] !== at && this.sing(at, i))
    this.trail = trail
    this.t = 0
    this.then = then
    this.show({ moves: [], counts: new Map() })
  }

  /** The echo's note is softer and rounder. */
  private sing(at: number, echo: number): void {
    const start = soundTime()
    if (start === undefined) return
    const pitch = NOTES[(at * 3) % NOTES.length]
    note(start + echo * 0.09, pitch, pitch, echo ? 0.55 : 0.28, echo ? 'sine' : 'triangle', echo ? 0.22 : 0.34)
  }

  private highAt = (at: number): number => (this.board.tiles[at].kind === 'plate' ? TOP + 0.06 : TOP)

  /** The gate rattles, because it is closed. */
  shake(at: number): void {
    const lamp = this.lamps.find((one) => one.at === at)
    if (lamp) lamp.power = 0.3
  }

  beamUp(): void {
    this.show({ moves: [], counts: new Map() })
    this.isLifting = true
    play('hum')
  }

  /** He has the crystal. */
  dance(): void {
    this.dancing = 2.4
    this.crystal.visible = false
    this.puffs.burst(this.view.spot(this.board.goal, 1), 40, 3.4, 0.2, SPARKS, 1)
  }

  // ---------- Every frame ----------

  update(dt: number): void {
    this.time += dt
    if (this.view.turn()) this.place()
    this.view.aim(this.hole.mesh)
    this.hole.update(dt)
    this.walk(dt)
    this.shine(dt)
    const beat = 1 + Math.sin(this.time * 4) * 0.05
    for (const mark of [...this.rings, this.good]) mark.scale.setScalar(beat)
    const gem = this.crystal.userData.gem as Mesh
    gem.rotation.y += dt * 0.9
    if (!calm.matches) gem.position.y = 0.85 + Math.sin(this.time * 2) * 0.06
    this.puffs.update(dt)
    this.view.placeShip(this.ship.group, this.him.model.position, this.isLifting, dt)
    this.ship.update(dt, this.isLifting ? 1 : 0)
    this.pull(dt)
  }

  private place(): void {
    this.tiles.forEach((tile, i) => this.view.spot(i, 0, tile.position))
    for (const { mesh, a, b } of this.joints) {
      const [from, to] = [this.view.spot(a), this.view.spot(b)]
      mesh.position.lerpVectors(from, to, 0.5)
      mesh.rotation.y = from.z === to.z ? 0 : Math.PI / 2
    }
    for (const { group, at, isGate } of this.lamps) {
      this.view.spot(at, group.position.y, group.position)
      if (!isGate) continue
      const [a, b] = this.board.next[at].map((next) => this.view.spot(next))
      // Turned a bit toward us, so that he sees its light and its shape even when he looks along it.
      group.rotation.y = a.z === b.z ? Math.PI / 2 + (group.position.x > 0 ? 0.45 : -0.45) : 0
    }
    this.view.spot(this.board.goal, TOP, this.crystal.position)
    const there = standing(this.board, this.trail)
    ;[this.him, ...this.echoes].forEach((one, i) => {
      this.view.spot(there[i], this.highAt(there[i]), one.to)
      one.from.copy(one.to)
    })
    this.show(this.hints)
  }

  private walk(dt: number): void {
    const wasWalking = this.t < 1
    this.t = Math.min(1, this.t + dt / STEP)
    const ease = this.t * this.t * (3 - 2 * this.t)
    this.dancing = Math.max(0, this.dancing - dt)
    const jump = this.dancing ? Math.abs(Math.sin(this.dancing * 7)) * 0.45 : 0
    ;[this.him, ...this.echoes].forEach((one, i) => {
      const { model, from, to } = one
      model.position.lerpVectors(from, to, ease)
      const isMoving = this.t < 1 && !from.equals(to)
      model.position.y += (isMoving ? Math.abs(Math.sin(this.t * Math.PI * 2)) * 0.09 : 0) + jump
      model.rotation.z = isMoving ? Math.sin(this.t * Math.PI * 2) * 0.13 : 0
      const around = Math.atan2(Math.sin(one.turn - model.rotation.y), Math.cos(one.turn - model.rotation.y))
      model.rotation.y += around * (1 - Math.exp(-16 * dt)) + (this.dancing ? dt * 7 : 0)
      // While they are at the same spot, he only sees himself. Then his echo steps out of him.
      if (i) model.visible = model.position.distanceTo(this.him.model.position) > 0.2
    })
    this.placeDots()
    if (!wasWalking || this.t < 1) return
    const { then } = this
    this.then = undefined
    then?.()
  }

  /** Golden dots on the floor show where the last echo will walk. The biggest one is next. */
  private placeDots(): void {
    const last = Math.max(0, ...this.board.late)
    const coming = this.isLifting || this.dancing ? [] : this.trail.slice(1, last).reverse()
    this.dots.forEach((dot, i) => {
      const at = coming[i]
      dot.visible = at !== undefined && at !== this.trail[0] && at !== this.trail[last]
      if (!dot.visible) return
      this.view.spot(at, this.markAt(at) + 0.01, dot.position)
      dot.scale.setScalar(1.5 - (i / last) * 0.8)
    })
  }

  private shine(dt: number): void {
    const there = standing(this.board, this.trail)
    for (const lamp of this.lamps) {
      // Somebody on the way has not pressed it yet, but a gate stays open for him as long as he is in it.
      const isOn = this.t > 0.6 ? (lamp.isGate ? there[0] === lamp.at || isOpen(this.board, there, lamp.at) : there.includes(lamp.at)) : lamp.power > 0.5
      const was = lamp.power
      lamp.power = MathUtils.damp(lamp.power, isOn ? 1 : 0, 13, dt)
      if (lamp.isGate && was < 0.5 && lamp.power >= 0.5) {
        play('sparkle')
        this.puffs.burst(this.view.spot(lamp.at, 0.7), 10, 1.5, 0.13, SPARKS, 1)
      } else if (!lamp.isGate && was < 0.5 && lamp.power >= 0.5) play('snap')
      lamp.light(lamp.power)
    }
  }

  /** The ship's beam lifts all of them up. */
  private pull(dt: number): void {
    this.lift = this.isLifting ? Math.min(1, this.lift + dt / 1.3) : 0
    this.beam.visible = this.isLifting
    if (!this.isLifting) return
    const { position } = this.him.model
    this.beam.position.set(position.x, 0, position.z)
    this.beam.scale.y = this.ship.group.position.y
    for (const { model } of [this.him, ...this.echoes]) model.position.y += this.lift ** 2 * 4.2
  }
}

function walker(model: Group): Walker {
  model.scale.setScalar(1.16)
  return { model, from: new Vector3(), to: new Vector3(), turn: 0 }
}

function isInside(part: Object3D, whole: Object3D): boolean {
  for (let node: Object3D | null = part; node; node = node.parent) if (node === whole) return true
  return false
}
