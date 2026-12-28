import { DirectionalLight, Group, HemisphereLight, MathUtils, PerspectiveCamera, Plane, Vector3, type Raycaster } from 'three'
import { calm, later } from '../core/engine'
import { note, play, soundTime } from '../core/sound'
import { Puffs } from '../world/effects'
import { sceneIn } from '../world/sky'
import { Supernova } from '../world/supernova'
import { IRON, type Board, type Move, type Piece, type Result, type State } from './furnaceBoard'
import { Body, Flight } from './furnaceBody'
import { FurnaceHand } from './furnaceHand'
import { freeSpace, FurnaceLanes } from './furnaceLanes'
import { FurnaceMarks, type Mark } from './furnaceMarks'
import { colorOf, cutStar } from './furnaceModels'

const FLAT = new Plane(new Vector3(0, 0, 1), 0)
/** A finger hides what is under it. */
const LIFT = matchMedia('(pointer: coarse)').matches ? 0.75 : 0
const MIDDLE = new Vector3(0, 0, 1.6)
const WHITE = ['#ffffff', '#ffe9a8', '#ffb347']
const DUST = ['#ff9a5a', '#b5542c', '#7a4a3a']
/** Seconds until a burped piece is gone. */
const GONE = 2

/** The star, cut open, and everything in it. */
export class FurnaceStage {
  readonly camera = new PerspectiveCamera(22, 1, 1, 400)
  readonly scene = sceneIn('space', 95).scene
  private readonly star = cutStar()
  private readonly all = new Group()
  private readonly marks = new FurnaceMarks()
  private readonly hand = new FurnaceHand()
  private readonly puffs = new Puffs(110)
  private readonly nova = new Supernova()
  private place!: FurnaceLanes
  private lanes: Body[][] = []
  private flight?: Flight
  private burped?: { body: Body; way: Vector3; time: number }
  private selected?: number
  /** Where his finger holds the piece. */
  private held?: Vector3
  /** Everything in one piece, when he is done. */
  private last?: Body
  private time = 0
  private layout = ''
  /** How hot it is, from 0 to 1. */
  heat = 1
  /** The star falls in, and comes back up. */
  isCold = false
  private size = 0.2
  private flash = 0

  constructor() {
    const sun = new DirectionalLight('#fff4e0', 3.2)
    sun.position.set(-3, 5, 8)
    this.all.add(this.star.mesh, this.marks.group, this.hand.group)
    this.scene.add(sun, new HemisphereLight('#ffe9d0', '#ff7a3a', 1.6), this.all, this.puffs.mesh, this.nova.mesh)
  }

  /** A new star, or the same one again. */
  lay(board: Board, state: State): void {
    this.place = new FurnaceLanes(board)
    for (const { model } of this.lanes.flat()) model.removeFromParent()
    this.flight = this.last = undefined
    this.lanes = state.lanes.map((lane) => lane.map((piece) => this.add(new Body(piece))))
    this.cut()
    this.isCold = false
    this.layout = ''
    this.select()
  }

  private cut(): void {
    const { uniforms, mesh } = this.star
    const { count, turn, reach, edge } = this.place
    uniforms.lanes.value = count
    uniforms.turn.value = turn
    uniforms.reach.value = reach
    uniforms.edge.value = edge
    mesh.scale.setScalar(edge * 1.4)
  }

  private add(body: Body): Body {
    this.all.add(body.model)
    return body
  }

  // ---------- Where things are ----------

  /** On top of the lane, or on the piece that it gets squeezed with. */
  private landing(from: number, to: number): Vector3 {
    const [mover, other] = [this.lanes[from].at(-1), this.lanes[to].at(-1)]
    const isSqueeze = mover?.piece === other?.piece && mover?.piece !== IRON
    return this.place.spot(to, this.lanes[to].length - (isSqueeze ? 1 : 0))
  }

  // ---------- Touching ----------

  /** The lane under his finger, or the space outside of the star. */
  pick(ray: Raycaster): number | 'out' | undefined {
    return this.place.at(this.point(ray))
  }

  private point(ray: Raycaster): Vector3 {
    return this.all.worldToLocal(ray.ray.intersectPlane(FLAT, new Vector3()) ?? new Vector3())
  }

  /** The outermost piece of this lane floats up, and marks show where it could go. Without a lane, nothing does. */
  select(lane?: number, marks: Mark[] = []): void {
    this.selected = lane
    this.held = undefined
    this.marks.show(marks, ({ to }) => this.landing(lane!, to))
    this.marks.hint()
    this.hand.hide()
    const lit = this.star.uniforms.lit.value.fill(0)
    if (lane !== undefined) lit[lane] = 0.5
    for (const { to, made, isTrap } of marks) if (made && !isTrap) lit[to] = 1
  }

  /** A yellow ring around the piece to take, or around the place for the one he has. */
  hint(lane: number): void {
    const { selected } = this
    this.marks.hint(selected === undefined ? this.place.spot(lane, this.lanes[lane].length - 1) : this.landing(selected, lane))
  }

  /** A hand shows this move until he takes something. */
  teach({ from, to }: Move): void {
    if (to === 'out') return
    this.hand.show(this.lanes[from].at(-1)!.piece, this.place.spot(from, this.lanes[from].length - 1), this.landing(from, to))
  }

  hold(ray: Raycaster): void {
    this.held = this.point(ray).setZ(1.4)
    this.held.y += LIFT
  }

  /** It wobbles, because that does not work. */
  shake(lane: number): void {
    this.lanes[lane].at(-1)?.push(9)
  }

  // ---------- What happens ----------

  move({ from, to }: Move, { made }: Result, then: () => void): void {
    this.select()
    if (to === 'out') return this.burp(from, then)
    const end = this.landing(from, to)
    const body = this.lanes[from].pop()!
    this.flight = new Flight(body, body.model.position.clone(), this.place.way(to, this.place.edge - 0.35).setZ(1.5), end, () => this.land(body, to, made, then))
  }

  private burp(from: number, then: () => void): void {
    const body = this.lanes[from].pop()!
    this.burped = { body, way: body.model.position.clone().setZ(0).normalize(), time: 0 }
    play('puff')
    this.puffs.burst(this.place.way(from, this.place.edge).add(this.all.position), 26, 3, 0.7, DUST, 1.6)
    then()
  }

  /** It stays there, or it gets squeezed with what is there, again and again. */
  private land(body: Body, to: number, [next, ...rest]: Piece[], then: () => void): void {
    if (!next) {
      this.lanes[to].push(body)
      body.push(3)
      play('thunk')
      return then()
    }
    const both = this.squeeze(body, to, next)
    const lane = this.lanes[to]
    if (!rest.length) {
      lane.push(both)
      return then()
    }
    const at = both.model.position.clone()
    this.flight = new Flight(both, at, at.clone().setZ(0.9), this.place.spot(to, lane.length - 1), () => this.land(both, to, rest, then))
  }

  private squeeze(body: Body, to: number, next: Piece): Body {
    const lane = this.lanes[to]
    for (const { model } of [body, lane.pop()!]) model.removeFromParent()
    const both = this.add(new Body(next, 0.45))
    both.model.position.copy(this.place.spot(to, lane.length))
    both.push(11)
    this.flash = Math.max(this.flash, 0.16 + next * 0.03)
    this.puffs.burst(this.all.localToWorld(this.place.spot(to, lane.length)), 12 + next * 3, 2.4, 0.24, [...WHITE, colorOf(next)], 0.8)
    ring(next)
    return both
  }

  /** What he made goes to the middle, and the star shines. */
  glow(made: Piece): void {
    this.flash = this.heat = 1
    this.last = this.lanes.flat().find(({ piece }) => piece === made)
    this.puffs.burst(this.all.position.clone().setZ(1), 50, 6, 0.4, WHITE, 1.6)
  }

  /** It falls in, and then it explodes. Only a tiny white star is left. */
  boom(then: () => void): void {
    this.isCold = true
    this.last = undefined
    later(1000, () => {
      play('boom')
      this.all.visible = false
      this.nova.mesh.position.copy(this.all.position)
      this.nova.mesh.scale.setScalar(this.place.edge * 1.7)
      this.nova.start(3)
      later(3400, then)
    })
  }

  // ---------- Every frame ----------

  update(dt: number): void {
    this.time += dt
    this.arrange()
    this.burn(dt)
    this.fly(dt)
    this.lanes.forEach((lane, l) => lane.forEach((body, i) => this.rest(body, l, i, dt)))
    this.float(dt)
    this.marks.update(this.time)
    this.hand.update(dt)
    this.puffs.update(dt)
    this.nova.update(dt)
  }

  /** As big as the screen allows, beside the buttons or above them. */
  private arrange(): void {
    const layout = `${innerWidth} ${innerHeight}`
    if (layout === this.layout) return
    this.layout = layout
    const [left, right, bottom, top] = freeSpace()
    const pixels = Math.min(innerWidth - left - right, innerHeight - bottom - top) / ((this.place.edge + 0.25) * 2)
    this.camera.position.z = innerHeight / pixels / 2 / Math.tan((this.camera.fov * Math.PI) / 360)
    this.all.position.set((left - right) / 2 / pixels, (bottom - top) / 2 / pixels, 0)
  }

  private burn(dt: number): void {
    const { heat, flash } = this.star.uniforms
    heat.value = MathUtils.damp(heat.value, this.isCold ? 0 : this.heat, 3, dt)
    flash.value = this.flash = MathUtils.damp(this.flash, 0, 2.6, dt)
    this.size = MathUtils.damp(this.size, this.isCold ? 0.12 : 1, this.isCold ? 3.4 : 5, dt)
    const breath = calm.matches ? 0 : Math.sin(this.time * 1.3) * 0.006
    this.all.scale.setScalar(this.size + this.flash * 0.05 + breath)
  }

  private fly(dt: number): void {
    const { flight } = this
    if (!flight?.update(dt)) return
    this.flight = undefined
    flight.then()
  }

  private rest(body: Body, lane: number, i: number, dt: number): void {
    if (body === this.last) {
      body.model.rotation.y += dt * 1.5
      body.glide(MIDDLE, 5, dt)
      return body.swing(2.1, dt)
    }
    const isOutside = i === this.lanes[lane].length - 1
    const isUp = isOutside && lane === this.selected
    const floating = this.place.spot(lane, i).setZ(isUp ? 1.3 + Math.sin(this.time * 5) * 0.12 : 0.4)
    if (isUp && this.held) body.glide(this.held, 26, dt)
    else body.glide(floating, 12, dt)
    // The ones that he can take are bigger, and move a little.
    const beat = isOutside && !calm.matches ? Math.sin(this.time * 3 + lane * 1.7) * 0.035 : 0
    body.swing((isUp ? 1.2 : isOutside ? 1.06 : 0.84) + beat, dt)
  }

  private float(dt: number): void {
    const { burped } = this
    if (!burped) return
    burped.time += dt
    burped.body.model.position.addScaledVector(burped.way, dt * 7)
    burped.body.model.rotation.x += dt * 4
    if (burped.time < GONE) return
    burped.body.model.removeFromParent()
    this.burped = undefined
  }
}

/** The heavier it gets, the deeper it sounds. */
function ring(piece: Piece): void {
  const now = soundTime()
  if (now === undefined) return
  const deep = [660, 587, 494, 392, 294, 196][piece - 1]
  note(now, deep, deep, 0.35, 'triangle', 0.5)
  note(now + 0.05, deep * 1.5, deep * 1.5, 0.4, 'sine', 0.35)
  note(now, 130, 50, 0.25, 'sine', 0.6)
}
