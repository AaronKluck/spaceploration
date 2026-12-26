import { Group, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, Plane, SphereGeometry, Vector3, type Raycaster, type Scene } from 'three'
import type { PlaceId } from '../content/places'
import { play } from '../core/sound'
import { Puffs } from '../world/effects'
import { WayArrows } from './ringArrows'
import { chunksOn, laneOf, LANES, turnedSpot, type Board, type Piece, type Spot, type Thing, type Wave } from './ringBoard'
import { bit, laneDots, marker, middleBall, ringDisc, snowball, thingModel } from './ringModels'
import { RingPeek } from './ringPeek'
import { at, BALL, polar, turnAngle, wayOf, type Polar } from './ringPlaces'
import { probeModel } from './slingModels'

const ICE = ['#ffffff', '#bfe9ff', '#8fd4f7']
/** Seconds for a snowball, for every wave of flying pieces, and for one turn of the rings. */
const THROW = 0.5
const WAVE = 0.75
const TURNING = 1.5
/** Where the probe waits: outside the rings. */
const PROBE = new Vector3(-3.75, 0.7, -3.35)
const MOST_DOTS = 420
const UP = new Vector3(0, 1, 0)
/** One color for each wave that the dotted lines show. */
const WAVE_COLORS = ['#ffffff', '#ffc93a', '#ff7bb8']
/** A chunk counts as tapped this far from its middle. */
const REACH = 0.62

/** Something that goes on for a while. `t` goes from 0 to 1. */
interface Act {
  seconds: number
  age: number
  step(t: number): void
  done?(): void
}

/** Shows the board, and everything that flies and breaks. It knows nothing about winning. */
export class RingStage {
  private readonly lanes = Array.from({ length: LANES }, () => new Group())
  private readonly things = new Map<Spot, { thing: Thing; model: Group; grown: number }>()
  private readonly middle: Mesh
  private readonly probe = probeModel()
  private readonly puffs = new Puffs(260)
  private readonly picked = marker('#ffc21f', 0.52)
  private hinted = false
  private readonly hint = marker('#ffe04a', 0.62)
  /** Rings around the chunks that the dotted lines reach: orange if they break, blue if they only crack. */
  private readonly targets = Array.from({ length: 10 }, (_, i) => marker(i < 5 ? '#ff8a1f' : '#58c8ff', 0.43))
  private readonly dots = WAVE_COLORS.map((color) => {
    const mesh = new InstancedMesh(new SphereGeometry(0.052, 10, 8), new MeshBasicMaterial({ color, depthTest: false, transparent: true }), MOST_DOTS)
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    mesh.count = 0
    return mesh
  })
  private readonly arrows = new WayArrows()
  private readonly bits: Mesh[] = []
  private acts: Act[] = []
  private readonly peek = new RingPeek()
  private peeked?: () => void
  private clock = 0
  private readonly plane = new Plane(UP, 0)
  private readonly holder = new Object3D()

  constructor(
    private readonly scene: Scene,
    id: PlaceId,
  ) {
    const { group, ball } = middleBall(id)
    this.middle = ball
    this.lanes.forEach((lane, i) => lane.add(laneDots(i)))
    this.probe.position.copy(PROBE)
    this.probe.scale.setScalar(1.25)
    scene.add(group, ringDisc(), ...this.lanes, this.probe, this.puffs.mesh, this.picked, this.hint, ...this.targets, ...this.dots, this.arrows.group)
    this.aim()
    this.showHint()
  }

  get busy(): boolean {
    return this.acts.length > 0
  }

  // ---------- Chunks ----------

  /** Puts everything on the board. New things pop up. */
  show(board: Board): void {
    for (const [spot, { thing }] of [...this.things]) if (board.get(spot) !== thing) this.take(spot)
    for (const [spot, thing] of board) if (!this.things.has(spot)) this.put(spot, thing, 0)
  }

  private put(spot: Spot, thing: Thing, grown = 1): void {
    const model = thingModel(thing)
    at(polar(spot), 0, model.position)
    model.rotation.y = spot * 2.1
    model.scale.setScalar(Math.max(grown, 0.001))
    this.lanes[laneOf(spot)].add(model)
    this.things.set(spot, { thing, model, grown })
  }

  private take(spot: Spot): void {
    this.things.get(spot)?.model.removeFromParent()
    this.things.delete(spot)
  }

  /** The chunk under his finger. Close is good enough. */
  tapped(ray: Raycaster): { spot: Spot; thing: Thing } | undefined {
    const hit = ray.ray.intersectPlane(this.plane, new Vector3())
    if (!hit) return undefined
    const near = [...this.things].map(([spot, { thing }]) => ({ spot: this.seen(spot), thing, away: at(polar(this.seen(spot))).distanceTo(hit) })).sort((a, b) => a.away - b.away)[0]
    return near && near.away < REACH ? near : undefined
  }

  wiggle(spot: Spot): void {
    const model = [...this.things].find(([at]) => this.seen(at) === spot)?.[1].model
    if (model) this.play(0.4, (t) => void (model.rotation.z = Math.sin(t * 18) * 0.3 * (1 - t)))
  }

  // ---------- Aiming ----------

  /** Marks a chunk, and draws where the pieces will go: one color for every wave. Without one, everything is hidden. */
  aim(spot?: Spot, waves: Wave[] = [], look = 0): void {
    this.picked.visible = spot !== undefined
    if (spot !== undefined) at(polar(spot), 0, this.picked.position)
    this.dots.forEach((mesh, i) => this.draw(mesh, i < look ? (waves[i]?.pieces ?? []) : []))
    this.arrows.show(waves[0]?.pieces ?? [])
    const next = look ? waves[1] : undefined
    const mark = (spots: Spot[], from: number) =>
      this.targets.slice(from, from + 5).forEach((ring, i) => {
        ring.visible = spots[i] !== undefined
        if (ring.visible) at(polar(spots[i]), 0, ring.position)
      })
    mark(next?.breaks ?? [], 0)
    mark(next?.cracks ?? [], 5)
  }

  private draw(mesh: InstancedMesh, pieces: Piece[]): void {
    let count = 0
    for (const piece of pieces) {
      const way = wayOf(piece)
      // Lines to nowhere stay short.
      const end = piece.hits === undefined ? Math.min(way.length, piece.gone ? 12 : 20) : way.length - 3
      // There is not much room between two rings.
      const start = way.length < 10 ? 2 : 4
      for (let i = start; i < end && count < MOST_DOTS; i += 2) {
        at(way[i], 0.05, this.holder.position)
        this.holder.scale.setScalar(piece.hits === undefined ? 0.65 : 1)
        this.holder.updateMatrix()
        mesh.setMatrixAt(count++, this.holder.matrix)
      }
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }

  /** A ring around the chunk that starts it all. */
  showHint(spot?: Spot): void {
    this.hinted = spot !== undefined
    if (spot !== undefined) at(polar(spot), 0, this.hint.position)
  }

  // ---------- Crashing ----------

  /** Throws a snowball, and then plays the chain reaction, wave after wave. */
  crash(spot: Spot, waves: Wave[], done: () => void): void {
    this.aim()
    this.showHint()
    const ball = snowball()
    this.scene.add(ball)
    const [from, to] = [PROBE.clone(), at(polar(spot))]
    play('boing')
    this.play(
      THROW,
      (t) => {
        ball.position.lerpVectors(from, to, t).setY(MathUtils.lerp(from.y, 0, t) + Math.sin(t * Math.PI) * 1.4)
        ball.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.6)
      },
      () => {
        ball.removeFromParent()
        this.wave(waves, 0, done)
      },
    )
  }

  private wave(waves: Wave[], i: number, done: () => void): void {
    const wave = waves[i]
    if (!wave) return done()
    for (const spot of wave.cracks) this.crack(spot)
    for (const spot of wave.breaks) this.burst(spot)
    play(wave.breaks.length ? (wave.breaks.length > 1 ? 'boom' : 'crunch') : 'thunk')
    if (!wave.pieces.length) return this.play(0.35, () => undefined, () => this.wave(waves, i + 1, done))
    const flying = wave.pieces.map((piece) => this.fly(piece))
    this.play(
      WAVE,
      (t) => flying.forEach((move) => move(t)),
      () => {
        this.bits.splice(0).forEach((b) => b.removeFromParent())
        this.wave(waves, i + 1, done)
      },
    )
  }

  private crack(spot: Spot): void {
    this.puffs.burst(at(polar(spot), 0.3), 8, 1.6, 0.22, ICE, 0.6)
    this.take(spot)
    this.put(spot, 'cracked')
    this.wiggle(spot)
  }

  private burst(spot: Spot): void {
    this.puffs.burst(at(polar(spot), 0.2), 20, 3, 0.42, ICE, 0.9)
    this.puffs.burst(at(polar(spot), 0.3), 6, 1.2, 0.5, ['#ffb14a', '#ffe08a'], 0.45)
    this.take(spot)
  }

  /** Two pieces fly close together, and leave a bit of snow behind. */
  private fly(piece: Piece): (t: number) => void {
    const way = wayOf(piece)
    const pair = [bit(), bit()]
    this.bits.push(...pair)
    this.scene.add(...pair)
    let puffed = 0
    return (t) => {
      const step = t * (way.length - 1)
      pair.forEach((b, i) => {
        const p = along(way, Math.max(0, step - i * 2.2))
        at(p, 0.05 + i * 0.12, b.position)
        b.rotation.set(t * 14 + i, t * 11, i * 2)
        b.scale.setScalar(piece.gone === 'space' ? 1 - t * 0.7 : 1)
      })
      if (step - puffed > 2.5) {
        puffed = step
        this.puffs.add(pair[0].position, new Vector3(), 0.13, 0.5, '#dff4ff')
      }
      if (t === 1 && piece.gone === 'saturn') this.puffs.burst(at(way.at(-1)!, 0.7), 9, 1.3, 0.34, ['#f3dfae', '#ffffff', '#dcb679'], 0.9)
    }
  }

  // ---------- Turning ----------

  /** Every lane goes around a bit. */
  turn(done: () => void): void {
    this.aim()
    play('hum')
    this.play(
      TURNING,
      (t) => this.lanes.forEach((lane, i) => (lane.rotation.y = turnAngle(i) * MathUtils.smootherstep(t, 0, 1))),
      () => {
        this.lanes.forEach((lane) => (lane.rotation.y = 0))
        const all = [...this.things].map(([spot, it]) => [turnedSpot(spot), it] as const)
        this.things.clear()
        for (const [spot, it] of all) {
          this.things.set(spot, it)
          it.model.rotation.y += turnAngle(laneOf(spot))
          at(polar(spot), 0, it.model.position)
        }
        done()
      },
    )
  }

  /** Turns everything to where it will be after the next turn, or back again. Until the next call, all spots are the ones he sees. */
  look(ahead: boolean, done: () => void): void {
    this.aim()
    play('tap')
    this.peek.isOn = ahead
    this.peeked = done
  }

  private updatePeek(dt: number): void {
    if (!this.peeked) return
    const turned = this.peek.update(dt)
    this.lanes.forEach((lane, i) => (lane.rotation.y = turnAngle(i) * turned))
    if (!this.peek.isThere) return
    const done = this.peeked
    this.peeked = undefined
    done()
  }

  /** Where he sees a thing right now. */
  private seen = (spot: Spot): Spot => (this.peek.isOn ? turnedSpot(spot) : spot)

  // ---------- Endings ----------

  /** The way is clear: the probe dives between Saturn and its rings, as Cassini did. */
  dive(done: () => void): void {
    play('puff')
    const start = this.probe.position.clone()
    const middle = new Vector3(-BALL - 0.12, 0.25, 0.35)
    const end = new Vector3(2.2, 1.2, 4.6)
    const ahead = new Vector3()
    const on = (t: number, out: Vector3) => {
      const s = 1 - t
      return out.set(0, 0, 0).addScaledVector(start, s * s).addScaledVector(middle, 2 * s * t * 1.35).addScaledVector(end, t * t)
    }
    this.play(
      2.3,
      (t) => {
        on(t, this.probe.position)
        on(Math.min(1, t + 0.02), ahead)
        this.probe.rotation.y = Math.atan2(-(ahead.z - this.probe.position.z), ahead.x - this.probe.position.x)
        this.probe.scale.setScalar(1.25 * (1 - 0.6 * Math.max(0, t - 0.6)))
        this.puffs.add(this.probe.position, new Vector3(), 0.2, 0.8, '#bfe6ff')
      },
      done,
    )
  }

  cheer(): void {
    for (let i = 0; i < 14; i++) this.puffs.burst(at({ r: 1.8 + Math.random() * 2.3, a: Math.random() * 7 }, 0.3), 7, 1.8, 0.24, ['#ffe27a', '#ffffff', '#8fe4ff'], 1.3)
  }

  /** What is left shakes and laughs. */
  tease(board: Board): void {
    chunksOn(board).forEach((spot) => this.wiggle(spot))
  }

  // ---------- Every frame ----------

  private play(seconds: number, step: (t: number) => void, done?: () => void): void {
    this.acts.push({ seconds, age: 0, step, done })
  }

  update(dt: number): void {
    this.clock += dt
    this.middle.rotation.y += dt * 0.08
    this.puffs.update(dt)
    this.updatePeek(dt)
    for (const it of this.things.values()) {
      if (it.grown >= 1) continue
      it.grown = Math.min(1, it.grown + dt * 3)
      it.model.scale.setScalar(it.grown * (1 + Math.sin(it.grown * Math.PI) * 0.25))
    }
    const beat = 1 + Math.sin(this.clock * 5) * 0.06
    this.picked.scale.setScalar(beat)
    this.arrows.update(this.clock)
    // It marks the board as it is now, not the next turn.
    this.hint.visible = this.hinted && !this.peeked && !this.peek.isOn
    this.hint.scale.setScalar(beat * (1 + Math.abs(Math.sin(this.clock * 3)) * 0.12))
    if (!this.acts.some(({ seconds }) => seconds === 2.3)) this.probe.position.y = PROBE.y + Math.sin(this.clock * 1.3) * 0.1
    // An act that ends may start the next one.
    for (const act of [...this.acts]) {
      act.age += dt
      act.step(Math.min(1, act.age / act.seconds))
      if (act.age < act.seconds) continue
      this.acts.splice(this.acts.indexOf(act), 1)
      act.done?.()
    }
  }
}

function along(way: Polar[], step: number): Polar {
  const i = Math.min(Math.floor(step), way.length - 1)
  const [a, b] = [way[i], way[Math.min(i + 1, way.length - 1)]]
  return { r: MathUtils.lerp(a.r, b.r, step - i), a: MathUtils.lerp(a.a, b.a, step - i) }
}
