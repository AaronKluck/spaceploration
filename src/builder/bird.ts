import { ConeGeometry, Group, MathUtils, Mesh, SphereGeometry, Vector3 } from 'three'
import { once } from '../core/once'
import { COLORS, solid } from '../world/paint'

const BLUE = '#1f86c9'
const FLIGHT_SECONDS = 1.6

/** A small bird that lands on a rocket which is going nowhere. */
export class Bird {
  readonly group = new Group()
  landed = false

  private time = 0
  private readonly from: Vector3
  private readonly wings: Mesh[]

  constructor(private readonly perch: Vector3) {
    this.from = perch.clone().add(new Vector3(5, 2.2, 1))
    this.wings = [-1, 1].map((side) => {
      const wing = solid(once('bird-wing', () => new SphereGeometry(0.13, 16, 10).scale(1, 0.16, 0.6)), '#155f94')
      wing.position.set(0, 0.17, side * 0.12)
      return wing
    })
    this.group.add(...bodyParts(), ...this.wings)
    this.group.scale.setScalar(1.5)
    this.update(0)
  }

  update(dt: number): void {
    this.time += dt
    const t = Math.min(1, this.time / FLIGHT_SECONDS)
    this.landed = t === 1
    this.group.position.lerpVectors(this.from, this.perch, MathUtils.smootherstep(t, 0, 1))
    const flap = this.landed ? 1.25 : Math.sin(this.time * 32) * 0.8
    this.wings.forEach((wing, i) => (wing.rotation.x = (i ? -1 : 1) * flap))
    if (this.landed) this.lookAround()
    else this.group.rotation.y = Math.PI
  }

  /** Little hops, turning one way and then the other. */
  private lookAround(): void {
    const beat = this.time * 1.3
    const hop = Math.max(0, Math.sin(beat * Math.PI * 2)) * (Math.floor(beat) % 2)
    this.group.position.y += hop * 0.09
    this.group.rotation.y = MathUtils.lerp(this.group.rotation.y, Math.floor(beat / 2) % 2 ? -2.6 : -0.5, 0.2)
  }
}

/** Facing along x, standing on y = 0. */
function bodyParts(): Mesh[] {
  const ball = (name: string, r: number, x: number, y: number, z = 0) =>
    once(`bird-${name}`, () => new SphereGeometry(r, 20, 14).translate(x, y, z))
  return [
    solid(once('bird-body', () => new SphereGeometry(0.15, 24, 16).scale(1.2, 0.95, 0.95).translate(0, 0.16, 0)), BLUE),
    solid(once('bird-belly', () => new SphereGeometry(0.13, 20, 14).translate(0.055, 0.135, 0)), '#ff9a4a'),
    solid(ball('head', 0.105, 0.15, 0.31), BLUE),
    solid(once('bird-beak', () => new ConeGeometry(0.035, 0.1, 12).rotateZ(-Math.PI / 2).translate(0.285, 0.3, 0)), COLORS.yellow),
    solid(once('bird-tail', () => new SphereGeometry(0.1, 14, 10).scale(1.3, 0.2, 0.55).rotateZ(-0.4).translate(-0.24, 0.2, 0)), '#155f94'),
    solid(ball('eye-1', 0.02, 0.215, 0.34, 0.066), COLORS.dark),
    solid(ball('eye-2', 0.02, 0.215, 0.34, -0.066), COLORS.dark),
  ]
}
