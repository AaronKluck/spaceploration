import { HemisphereLight, MathUtils, Scene, Vector3, type PerspectiveCamera } from 'three'
import { calm, renderer } from '../core/engine'
import { once } from '../core/once'
import { WarpShip } from '../galaxy/warpShip'
import { reflections } from '../world/sky'
import { CloseHole } from './closeHole'
import { lightsAtHole, widen } from './closeUp'

const { degToRad, lerp, smoothstep } = MathUtils
const HOLE = new Vector3()
/** How close the ship gets, and when it leaves, in seconds. */
const [NEAREST, LEAVES] = [5.6, 10]

/** It looks this many degrees ahead, so that the stars rush past beside the hole. */
const AHEAD = 22

/** The ship flies once around the black hole, close above the glowing gas, and shoots away. */
export class AroundHole {
  readonly scene = new Scene()
  readonly ship = new WarpShip()
  private readonly hole = new CloseHole()

  constructor(private readonly camera: PerspectiveCamera) {
    this.scene.environment = once('reflect-space', () => reflections(renderer, 'space'))
    this.scene.environmentIntensity = 0.5
    this.ship.group.scale.setScalar(0.17)
    // The ship and its lights move with the camera.
    this.camera.add(...lightsAtHole(), this.ship.group)
    this.scene.add(this.camera, this.hole.mesh, new HemisphereLight('#b8c4ff', '#ff9a50', 0.7))
  }

  update(t: number, dt: number): void {
    const near = smoothstep(t, 0, 4.5)
    const leaving = Math.max(0, t - LEAVES)
    const far = lerp(15, NEAREST, near) * Math.exp(leaving * leaving * 0.24)
    const around = Math.PI * 2 * (0.12 * (t / LEAVES) + 0.88 * smoothstep(t, 0, LEAVES + 1.5))
    const above = lerp(0.3, 0.13, near) + 0.16 * smoothstep(t, LEAVES - 3, LEAVES + 2)
    this.camera.position.set(Math.sin(around) * Math.cos(above), Math.sin(above), Math.cos(around) * Math.cos(above)).multiplyScalar(far)
    this.camera.lookAt(HOLE)
    // It leans into the turn, and looks a bit ahead.
    const turning = near * (1 - smoothstep(t, LEAVES - 1, LEAVES + 2))
    this.camera.rotateY(degToRad(-AHEAD * Math.min(1, this.camera.aspect * 0.8) * turning))
    this.camera.rotateZ(degToRad(calm.matches ? 0 : 13 * turning))
    widen(this.camera, lerp(50, 66, turning))
    this.placeShip(t, leaving)
    this.ship.update(dt, smoothstep(leaving, 0, 2.5))
    this.camera.updateMatrixWorld()
    this.hole.update(dt, this.camera)
  }

  private placeShip(t: number, leaving: number): void {
    const wide = Math.min(1, this.camera.aspect)
    const bob = calm.matches ? 0 : Math.sin(t * 1.4) * 0.03
    this.ship.group.position.set((-0.5 + 0.35 * smoothstep(t, 1, 7)) * wide, -0.42 - (1 - wide) * 0.2 + bob, -2)
    this.ship.group.rotation.set(0, 0.35, 0.1 * Math.sin(t * 0.8) + 0.12 * smoothstep(leaving, 0, 2))
  }

  dispose(): void {
    this.camera.clear()
    this.hole.dispose()
  }
}
