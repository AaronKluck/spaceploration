import { AdditiveBlending, BoxGeometry, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { calm, later } from '../core/engine'
import { play } from '../core/sound'
import { crystalModel, floorTile, gateModel, ghostModel } from '../minigames/echoModels'
import { Puffs } from '../world/effects'
import { light, paint, solid } from '../world/paint'
import { sceneIn } from '../world/sky'
import { BigGlove } from './bigGlove'
import { BlackHole } from './blackHole'
import { clockFace, deck, gold, ring, tripod } from './goldenParts'
import type { World } from './world'

/** Where the black hole hangs in the sky, and how big its dark ball is. It leans to one side. */
const HOLE = new Vector3(-0.6, 8.2, -48)
const BALL = 3.5
const LEAN = -0.2
const GAP = 1.3
/** The way out to a crystal, over tiles like the ones in the puzzle. */
const WALK: [number, number][] = [[2, -7.2], [2, -8.5], [3.3, -8.5], [3.3, -9.8], [3.3, -11.1], [4.6, -11.1], [4.6, -12.4]]
/** Where the second clock hangs, and how far down it goes. */
const [HOOK, DEEP] = [new Vector3(-1.22, 1.3, -0.6), new Vector3(-5.2, 3.6, -21)]
const LIGHTS = 18

/** The deck of the golden station. Whoever built it is asleep, far away. The ids of the things are the ones in src/content/sagittariusA.ts. */
export function goldenStationWorld(): World {
  const { scene } = sceneIn('space', 95)
  const sun = light(scene, 7, new Vector3(-4, 8, 7))
  sun.color.set('#ffe6cc')
  // The gas shines from behind, so everything has a warm edge. It comes from the side, or the floor would shine into his eyes.
  const glow = new DirectionalLight('#ff9a45', 1.3)
  glow.position.set(-30, 14, -20)
  const bright = { sun: sun.intensity, glow: glow.intensity }
  const hole = new BlackHole(BALL, { above: 11, lean: MathUtils.radToDeg(LEAN) })
  hole.mesh.position.copy(HOLE)
  const catcher = ring()
  catcher.group.scale.setScalar(6)
  catcher.group.position.set(0, 1.3, -8)
  const floor = deck(4, GAP)
  floor.position.z = -1.2
  const puffs = new Puffs(60)

  const walk = new Group().add(...WALK.map(([x, z]) => put(floorTile(), x, -0.1, z)))
  const gem = crystalModel()
  gem.position.set(4.6, 0, -12.4)
  const gates = [gateModel(0), gateModel(1)]
  put(gates[0].group, 2, 0, -8.5)
  put(gates[1].group, 3.3, 0, -9.8)
  gates.forEach((gate) => gate.light(0))

  // ---------- Two clocks, one of them on a rope ----------

  const clocks = new Group()
  clocks.position.set(-1.95, 0, 0.1)
  const [near, far] = [clockFace(), clockFace()]
  near.group.scale.setScalar(0.42)
  near.group.position.y = 1.42
  clocks.add(tripod(0.34), near.group)
  const rope = new Mesh(new CylinderGeometry(0.014, 0.014, 1, 6).translate(0, 0.5, 0).rotateX(Math.PI / 2), paint('#fff0c8'))
  /** How far down the second clock is, and what both clocks show. */
  const time = { down: 0, goal: 0, near: 0, far: 0 }

  // ---------- The lamp, and the light that comes back ----------

  const lamp = new Group().add(tripod(0.3))
  lamp.position.set(0.1, 0, 0.2)
  const head = new Group()
  head.position.y = 1.1
  const bulb = new MeshBasicMaterial({ color: '#ffe9a8', toneMapped: false })
  head.add(
    solid(new CylinderGeometry(0.13, 0.26, 0.3, 7).rotateX(-Math.PI / 2), gold()),
    solid(new SphereGeometry(0.15, 20, 14).translate(0, 0, 0.17), paint('#3b4384')),
    new Mesh(new SphereGeometry(0.075, 14, 10).translate(0, 0, 0.29), bulb),
    new Mesh(new CylinderGeometry(0.22, 0.22, 0.02, 7).rotateX(Math.PI / 2).translate(0, 0, -0.16), bulb),
  )
  head.rotation.x = 0.13
  lamp.add(head)
  const beads = new InstancedMesh(new SphereGeometry(1, 10, 8), new MeshBasicMaterial({ color: '#ffe9b4', transparent: true, blending: AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false }), LIGHTS)
  beads.frustumCulled = false
  beads.renderOrder = 7
  /** Seconds since the flash, and how much of his echo is there. */
  let flash = Infinity
  const echo = ghostModel()
  echo.position.set(0.92, 0, 0.5)
  let echoUp = 0
  /** Everything else gets darker while the light is on its way, so that he sees it, and then his echo. */
  let dark = 0

  // ---------- The glove, and its ball ----------

  const glove = new BigGlove()
  const hand = new Group().add(tripod(0.3), glove.group)
  hand.position.set(1.95, 0, 0)
  glove.group.position.y = 1.42
  glove.group.rotation.x = -0.3
  glove.group.scale.setScalar(0.92)
  const ball = solid(new SphereGeometry(0.17, 24, 16), paint('#3fd6c4'))
  scene.add(ball)
  /** Seconds since the throw. */
  let throwing = Infinity

  scene.add(new HemisphereLight('#a9b4ff', '#ff8a3c', 1), glow, hole.mesh, catcher.group, floor, walk, gem, ...gates.map(({ group }) => group), ...furniture(), clocks, far.group, rope, lamp, beads, echo, hand, puffs.mesh)

  const spot = new Vector3()
  const other = new Vector3()
  const one = new Object3D()

  /** Out to the black hole, once around it, and back. `t` goes from 0 to 1. `wide` is how far around, and `flat` how flat that way is. */
  function trip(t: number, from: Vector3, wide: number, flat: number, out: Vector3): Vector3 {
    const [go, back] = [0.27, 0.73]
    const turn = MathUtils.clamp((t - go) / (back - go), 0, 1) * Math.PI * 2
    // It starts at the bottom, comes up on the right, and goes behind the top.
    const [across, deep] = [Math.sin(turn) * wide, Math.cos(turn) * wide]
    out.set(across, -deep * flat, deep * (1 - flat) * 1.2).applyAxisAngle(other.set(0, 0, 1), LEAN).add(HOLE)
    const far = t < go ? t / go : t > back ? (1 - t) / (1 - back) : 1
    return out.lerpVectors(from, out, far * far * (3 - 2 * far))
  }

  const pokes: Record<string, () => void> = {
    clock() {
      play('thunk')
      time.goal = 1
      later(11_000, () => (time.goal = 0))
    },
    lamp() {
      play('sparkle')
      flash = 0
    },
    glove() {
      play('puff')
      glove.closed = 0
      throwing = 0
    },
  }

  return {
    scene,
    things: { clock: { at: anchor(clocks, 2), size: 0.3 }, lamp: { at: anchor(lamp, 1.5), size: 0.3 }, glove: { at: anchor(hand, 2.15), size: 0.35 } },
    update(dt) {
      hole.update(dt)
      catcher.group.rotation.z += dt * (calm.matches ? 0.01 : 0.03)
      gem.userData.gem.rotation.y += dt
      puffs.update(dt)
      moveClocks(dt)
      moveLight(dt)
      moveBall(dt)
    },
    poke: (id) => pokes[id](),
  }

  function moveClocks(dt: number): void {
    time.down = MathUtils.damp(time.down, time.goal, 0.9, dt)
    time.near += dt * 1.6
    // The closer it is to the black hole, the slower it goes. It never makes up for that.
    time.far += dt * 1.6 * (1 - 0.88 * time.down)
    near.turn(time.near)
    far.turn(time.far)
    far.group.position.lerpVectors(HOOK, DEEP, time.down)
    // Bigger than it should be down there, or he could not see its hands.
    far.group.scale.setScalar(MathUtils.lerp(0.3, 1.15, time.down))
    spot.set(-1.95, 1.05, 0.1)
    rope.position.copy(spot)
    rope.lookAt(far.group.position)
    rope.scale.z = spot.distanceTo(far.group.position)
  }

  function moveLight(dt: number): void {
    flash += dt
    const t = flash / 4.6
    bulb.color.set('#ffe9a8').multiplyScalar(0.7 + 2.5 * Math.max(0, 1 - flash * 1.6))
    const from = lamp.localToWorld(new Vector3(0, 1.1, -0.2))
    beads.visible = t < 1.06
    for (let i = 0; i < LIGHTS; i++) {
      const at = t - i * 0.005
      trip(MathUtils.clamp(at, 0, 1), from, BALL * 1.16, 1, one.position)
      one.scale.setScalar(at > 0 && at < 1 ? (0.05 + (one.position.distanceTo(from) / 50) * 0.42) * (1 - i / LIGHTS) : 0)
      one.updateMatrix()
      beads.setMatrixAt(i, one.matrix)
    }
    beads.instanceMatrix.needsUpdate = true
    const isHere = t > 1 && t < 2.6
    darken(t < 2.6 ? 1 : 0, dt)
    if (isHere && echoUp === 0) {
      play('chimes')
      puffs.burst(echo.position.clone().setY(0.9), 16, 1, 0.12, ['#ffe08a', '#ff9d14'], 1.2)
    }
    echoUp = isHere ? MathUtils.damp(echoUp, 1, 6, dt) : Math.max(0, echoUp - dt * 2)
    echo.visible = echoUp > 0.01
    echo.scale.setScalar(Math.max(0.01, echoUp) * 1.25)
    echo.rotation.y = -0.1 + Math.sin(flash * 5) * 0.3
    echo.position.y = calm.matches ? 0.3 : 0.3 + Math.abs(Math.sin(flash * 5)) * 0.12
  }

  function darken(goal: number, dt: number): void {
    dark = MathUtils.damp(dark, goal, 3, dt)
    hole.shine(1 - 0.7 * dark)
    catcher.lamps(0.9 - 0.7 * dark)
    sun.intensity = bright.sun * (1 - 0.65 * dark)
    glow.intensity = bright.glow * (1 - 0.8 * dark)
  }

  function moveBall(dt: number): void {
    const before = throwing
    throwing += dt
    const t = throwing / 5
    glove.update(dt)
    // It swings when he throws.
    glove.group.rotation.x = -0.3 - 0.9 * Math.max(0, Math.sin(Math.min(1, throwing * 1.6) * Math.PI))
    glove.palm.getWorldPosition(spot)
    trip(Math.min(1, t), spot, BALL * 2.7, 0.24, ball.position)
    ball.scale.setScalar(1 + (ball.position.distanceTo(spot) / 50) * 4.5)
    if (before < 5 && throwing >= 5) {
      play('pop')
      glove.closed = 1
      puffs.burst(spot, 12, 1, 0.1, ['#ffffff', '#7dfff0'], 1.4)
      later(1300, () => (glove.closed = 0.25))
    }
  }
}

/** Things that somebody with other hands and longer legs left behind. */
function furniture(): Object3D[] {
  const door = new Group()
  door.add(
    solid(new RoundedBoxGeometry(1.15, 3.7, 0.3, 4, 0.12).translate(0, 1.85, 0), gold()),
    solid(new RoundedBoxGeometry(0.86, 3.4, 0.34, 4, 0.1).translate(0, 1.72, 0), paint('#35407e')),
    ...[0.75, 1.75, 2.75].map((y) => solid(new SphereGeometry(0.09, 16, 12).translate(0.26, y, 0.24), gold())),
  )
  put(door, -4.1, 0, -3.4).rotation.y = 0.35
  const steps = new Group().add(...[0, 1, 2].map((i) => solid(new RoundedBoxGeometry(1.2, 0.85 * (i + 1), 0.8, 3, 0.06).translate(0, 0.425 * (i + 1), -i * 0.8), paint(i % 2 ? '#7f8fd0' : '#6a78bb'))), ...[0, 1, 2].map((i) => solid(new RoundedBoxGeometry(1.24, 0.07, 0.84, 2, 0.03).translate(0, 0.85 * (i + 1), -i * 0.8), gold())))
  put(steps, 4.3, 0, -2.4).rotation.y = -0.45
  const rail = [-1, 1].map((side) => put(solid(new BoxGeometry(2.2, 0.16, 0.16), gold()), side * 6, -0.15, -5))
  return [door, steps, ...rail]
}

function put<T extends Object3D>(one: T, x: number, y: number, z: number): T {
  one.position.set(x, y, z)
  return one
}

function anchor(on: Object3D, up: number): Object3D {
  const at = new Group()
  at.position.y = up
  on.add(at)
  return at
}
