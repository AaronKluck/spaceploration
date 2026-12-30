import { Group, MathUtils, Plane, Raycaster, Vector3, type Mesh, type Object3D, type Scene } from 'three'
import type { WorldId } from '../world/worlds'
import { Puffs } from '../world/effects'
import { planet } from '../world/planets'
import { TELESCOPE } from './tugDeal'
import { aimRing, arrow, desk, glint, homeRing, iceBall, littleWorld, numberTag, peephole, PencilLine, probeModel, telescope, trail } from './tugModels'
import { angleTo, far, type Ice, type Line, type Point, type Sky } from './tugSky'

/** Last night, tonight, and when he looks. Every night has its own color. */
export const NIGHT = { before: '#ff9ed2', now: '#8fd0ff', next: '#ffd23e' }

const TABLE = new Plane(new Vector3(0, 0, 1), 0)
/** How long the telescope takes to turn, and the peephole to open. */
const SWING_SECONDS = 0.6
const OPEN_SECONDS = 0.7
const PULL_SECONDS = 1.1
const WORLD_SIZE = 0.52
/** Different every time, so that he never knows what he will find. */
const LITTLE_WORLDS = ['#c9876a', '#a9b7c9', '#d8c08a', '#9fc4b4']

interface Hole {
  group: Group
  size: number
  age: number
  /** Rises out of the hole. */
  world?: Object3D
  opened: () => void
}

interface Ball {
  ice: Ice
  ball: Object3D
  /** From 0 to 1. */
  pulled: number
  /** Waits until the ball has moved. */
  arrow?: Object3D
}

/** Shows the desk, the star chart and everything on it. It knows nothing about the rules. */
export class TugStage {
  readonly board = new Group()
  readonly puffs = new Puffs(120)
  private readonly scope = telescope()
  private readonly ring = aimRing()
  private readonly pieces = new Group()
  private balls: Ball[] = []
  private readonly lines = new Map<Ice, PencilLine>()
  private tags: Mesh[] = []
  private holes: Hole[] = []
  private planet?: Mesh
  private aimAngle = 0.6
  private littleWorlds = 0

  constructor(
    scene: Scene,
    private readonly big: WorldId,
  ) {
    this.scope.group.position.set(TELESCOPE.x, TELESCOPE.y, 0)
    this.scope.group.scale.setScalar(0.92)
    this.ring.visible = false
    this.board.add(desk(), this.scope.group, this.ring, this.pieces)
    scene.add(this.board, this.puffs.mesh)
  }

  /** A new star chart. The ice starts in its rings, and then something tugs it out. */
  lay(sky: Sky): void {
    this.pieces.clear()
    this.lines.clear()
    this.tags = []
    this.holes = []
    this.ring.visible = false
    this.balls = []
    for (const ice of sky.ice) {
      this.add(ice)
      if (sky.path) this.pieces.add(this.nightTag(ice))
    }
    this.planet = undefined
    if (sky.planet) {
      const { group, ball } = planet(this.big)
      group.scale.setScalar(0.72)
      group.position.set(sky.planet.x, sky.planet.y, 0.62)
      // North points up the chart, and a bit toward us.
      group.rotation.x = 0.5
      this.pieces.add(group)
      this.planet = ball
    }
  }

  /** Puts a ball of ice or a probe on the chart, in its ring. Then something tugs it out. */
  add(ice: Ice): void {
    const ball = ice.probe ? probeModel() : ice.before ? iceBall('#ffe3f2', '#d9489a') : iceBall()
    this.pieces.add(homeRing(ice.home, ice.probe ? '#ffd27a' : ice.before ? NIGHT.before : '#9fd4ff'), ball)
    const one: Ball = { ice, ball, pulled: 0 }
    this.balls.push(one)
    this.placeIce(one)
  }

  /** On the side of the ring that the ball did not go to. */
  private nightTag({ home, now, before }: Ice): Mesh {
    const away = angleTo(now, home)
    const at = { x: home.x + Math.cos(away) * 0.75, y: home.y + Math.sin(away) * 0.75 }
    const tag = numberTag(before ? 1 : 2, at, before ? NIGHT.before : NIGHT.now)
    this.tags.push(tag)
    return tag
  }

  /** Shows how the hidden world moves from night to night. */
  showTrail(spots: Point[]): void {
    const between = Array.from({ length: spots.length - 3 }, () => '#ffffff')
    this.pieces.add(trail(spots, [NIGHT.before, NIGHT.now, ...between, NIGHT.next]))
  }

  /** The spot on the chart under his finger. */
  spot(ray: Raycaster): Point | undefined {
    const hit = ray.ray.intersectPlane(TABLE, new Vector3())
    return hit ? this.board.worldToLocal(hit) : undefined
  }

  // ---------- Pencil lines ----------

  /** A line that is not aligned with the tug is dim. */
  draw(ice: Ice, line: Line, color?: string, isDim = false): void {
    let pencil = this.lines.get(ice)
    if (!pencil) {
      pencil = new PencilLine()
      this.lines.set(ice, pencil)
      this.pieces.add(pencil.mesh)
    }
    pencil.draw(line, color, isDim)
  }

  erase(ice: Ice): void {
    this.lines.get(ice)?.mesh.removeFromParent()
    this.lines.delete(ice)
  }

  /** Arrows that show which way each ball went, once it has moved. */
  addArrows(): void {
    for (const one of this.balls) {
      one.arrow = arrow(one.ice.home, one.ice.now)
      one.arrow.visible = false
      this.pieces.add(one.arrow)
    }
  }

  // ---------- The telescope ----------

  aim(at: Point, size: number): void {
    this.ring.visible = true
    this.ring.position.set(at.x, at.y, 0)
    this.ring.scale.set(size, size, 1)
    this.aimAngle = angleTo(TELESCOPE, at)
  }

  hideAim(): void {
    this.ring.visible = false
  }

  /** Opens a peephole there. If something is in it, it rises out. */
  open(at: Point, size: number, what: 'world' | 'little' | 'nothing', opened: () => void): void {
    this.ring.visible = false
    this.aimAngle = angleTo(TELESCOPE, at)
    const group = peephole()
    group.position.set(at.x, at.y, 0)
    group.scale.set(0.001, 0.001, 1)
    this.pieces.add(group)
    const hole: Hole = { group, size, age: -SWING_SECONDS, opened }
    if (what !== 'nothing') {
      hole.world = what === 'world' ? planet('neptune').group : littleWorld(LITTLE_WORLDS[this.littleWorlds++ % LITTLE_WORLDS.length])
      hole.world.position.set(at.x, at.y, -1)
      hole.world.scale.setScalar(0.001)
      this.pieces.add(hole.world)
    }
    this.holes.push(hole)
  }

  /** Something shines at the edge of the last look, on the side where the hidden world is. */
  shine(from: Point, toward: Point, size: number): void {
    const light = glint()
    light.position.set(from.x, from.y, light.position.z)
    light.rotation.z = angleTo(from, toward)
    light.scale.setScalar(size)
    this.pieces.add(light)
  }

  sparkle(at: Point): void {
    this.puffs.burst(this.board.localToWorld(new Vector3(at.x, at.y, 0.8)), 46, 4.5, 0.34, ['#ffe27a', '#ffffff', '#8fd4ff'], 1.2)
  }

  // ---------- Every frame ----------

  update(dt: number): void {
    for (const one of this.balls) {
      if (one.pulled === 1) continue
      one.pulled = Math.min(1, one.pulled + dt / PULL_SECONDS)
      this.placeIce(one)
      if (one.arrow) one.arrow.visible = one.pulled === 1
    }
    const { tube } = this.scope
    const turn = MathUtils.euclideanModulo(this.aimAngle - tube.rotation.z + Math.PI, Math.PI * 2) - Math.PI
    tube.rotation.z += turn * (1 - Math.exp(-7 * dt))
    // The chart is turned on a tall screen, but the numbers must not be.
    for (const tag of this.tags) tag.rotation.z = -this.board.rotation.z
    for (const hole of this.holes) this.openHole(hole, dt)
    if (this.planet) this.planet.rotation.y += dt * 0.15
    this.puffs.update(dt)
  }

  /** Slowly at first, and then a jump, so he notices that something pulls. */
  private placeIce({ ice, ball, pulled }: Ball): void {
    const by = MathUtils.clamp((pulled - 0.35) / 0.65, 0, 1) ** 2
    ball.position.x = MathUtils.lerp(ice.home.x, ice.now.x, by)
    ball.position.y = MathUtils.lerp(ice.home.y, ice.now.y, by)
    ball.rotation.z = by * far(ice.home, ice.now) * (ice.probe ? 0.3 : 2)
  }

  private openHole(hole: Hole, dt: number): void {
    const before = hole.age
    hole.age += dt
    const open = MathUtils.smootherstep(hole.age / OPEN_SECONDS, 0, 1)
    hole.group.scale.set(Math.max(0.001, open * hole.size), Math.max(0.001, open * hole.size), 1)
    if (hole.world) {
      const up = MathUtils.smootherstep(hole.age / OPEN_SECONDS - 0.5, 0, 1)
      hole.world.position.z = MathUtils.lerp(-0.6, 0.9, up)
      hole.world.scale.setScalar(Math.max(0.001, up * WORLD_SIZE))
      hole.world.rotation.y += dt * 0.6
    }
    if (before < OPEN_SECONDS && hole.age >= OPEN_SECONDS) hole.opened()
  }
}
