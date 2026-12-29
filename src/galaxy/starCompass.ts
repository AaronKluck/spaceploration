import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, InstancedMesh, LatheGeometry, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial, Object3D, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'

const LIGHTS = 22
const HOME = new Vector3(-0.52, 0.3, 0.42)

/** An old machine that somebody left behind: a three-sided stand with a ball of little lights over it. Each light is a pulsar. */
export class StarCompass {
  readonly group = new Group()
  private readonly ball = new Group()
  private readonly lights: InstancedMesh
  private readonly rings: Mesh[]
  private readonly way: Mesh
  private readonly home: Mesh
  private readonly beats = Array.from({ length: LIGHTS }, (_, i) => 0.7 + ((i * 7) % 11) * 0.17)
  private readonly color = new Color()
  private time = 0
  /** 1 while it shows him the way home. */
  private shows = 0
  private wants = 0

  constructor() {
    const stand = solid(once('compass-stand', standShape), paint('#7d6bb0', 'metal'))
    const bowl = solid(once('compass-bowl', () => new LatheGeometry([[0, 0.02], [0.3, 0.04], [0.52, 0.16], [0.58, 0.3], [0.62, 0.3], [0.58, 0.1], [0.34, -0.06], [0, -0.08]].map(([x, y]) => new Vector2(x, y)), 48)), paint('#d9b35a', 'metal'))
    bowl.position.y = 0.62
    const glow = new Mesh(once('compass-glow', () => new CylinderGeometry(0.42, 0.42, 0.02, 40)), new MeshBasicMaterial({ color: '#3fe0d0' }))
    glow.position.y = 0.72
    const places = Array.from({ length: LIGHTS }, (_, i) => {
      const y = 1 - ((i + 0.5) / LIGHTS) * 2
      const side = Math.sqrt(1 - y * y)
      return new Vector3(Math.cos(i * 2.4) * side, y, Math.sin(i * 2.4) * side).multiplyScalar(0.36 + ((i * 5) % 7) * 0.045)
    })
    this.lights = new InstancedMesh(once('compass-light', () => new SphereGeometry(0.035, 10, 8)), new MeshBasicMaterial(), LIGHTS)
    const spot = new Object3D()
    places.forEach((at, i) => {
      spot.position.copy(at)
      spot.scale.setScalar(0.8 + (i % 3) * 0.3)
      spot.updateMatrix()
      this.lights.setMatrixAt(i, spot.matrix)
      this.lights.setColorAt(i, this.color.set('#ffffff'))
    })
    const lines = new LineSegments(
      new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(places.flatMap((at) => [0, 0, 0, at.x, at.y, at.z])), 3)),
      new LineBasicMaterial({ color: '#58d8e8', transparent: true, opacity: 0.35, depthWrite: false }),
    )
    this.rings = [0, 1].map((i) => new Mesh(once(`compass-ring-${i}`, () => new TorusGeometry(0.72 + i * 0.07, 0.016, 8, 64)), paint(i ? '#e8c46a' : '#8fd8e0', 'metal')))
    this.way = new Mesh(once('compass-way', () => new CylinderGeometry(0.014, 0.014, 1, 8).translate(0, 0.5, 0)), new MeshBasicMaterial({ color: '#ffd23e' }))
    this.way.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), HOME.clone().normalize())
    this.home = new Mesh(once('compass-home', () => new SphereGeometry(0.07, 18, 14)), new MeshBasicMaterial({ color: '#4aa8ff' }))
    this.home.position.copy(HOME)
    this.ball.add(this.lights, lines, this.way, this.home)
    this.ball.position.y = 1.5
    for (const ring of this.rings) ring.position.y = 1.5
    this.group.add(stand, bowl, glow, this.ball, ...this.rings)
  }

  /** It draws a line to the Earth. */
  showWay(): void {
    this.wants = 7
  }

  update(dt: number): void {
    const step = calm.matches ? dt * 0.3 : dt
    this.time += step
    this.wants = Math.max(0, this.wants - dt)
    this.shows = MathUtils.damp(this.shows, this.wants ? 1 : 0, 2.2, dt)
    this.ball.rotation.y += step * 0.25 * (1 - this.shows)
    this.ball.position.y = 1.5 + Math.sin(this.time * 0.9) * 0.03
    // Turns until the line points at us.
    if (this.shows > 0.02) this.ball.rotation.y = MathUtils.damp(this.ball.rotation.y, Math.round(this.ball.rotation.y / (Math.PI * 2)) * Math.PI * 2, 3 * this.shows, dt)
    this.rings.forEach((ring, i) => ring.rotation.set(1.2 + Math.sin(this.time * 0.4 + i) * 0.5, this.time * (i ? -0.3 : 0.22), 0))
    // Every one has its own beat, all of them slow and soft.
    for (let i = 0; i < LIGHTS; i++) this.lights.setColorAt(i, this.color.set(i % 3 ? '#9ff2ff' : '#ffe6a0').multiplyScalar(0.35 + 1.1 * (0.5 + 0.5 * Math.sin(this.time * this.beats[i] * 2.2 + i)) ** 3))
    this.lights.instanceColor!.needsUpdate = true
    this.way.scale.set(1, HOME.length() * this.shows + 0.001, 1)
    this.home.scale.setScalar(0.001 + this.shows * (1 + Math.sin(this.time * 3) * 0.12))
  }
}

/** Three bent legs that grow together, for somebody with other hands and feet than ours. */
const standShape = () =>
  mergeGeometries([
    ...[0, 1, 2].flatMap((i) => {
      const turn = (i / 3) * Math.PI * 2 + 0.5
      return [
        new CylinderGeometry(0.07, 0.13, 0.62, 12).rotateX(0.42).translate(0, 0.3, 0.3).rotateY(turn),
        new SphereGeometry(0.17, 18, 12).scale(1, 0.42, 1.3).translate(0, 0.06, 0.45).rotateY(turn),
      ]
    }),
    new TorusGeometry(0.24, 0.045, 10, 36).rotateX(Math.PI / 2).translate(0, 0.42, 0),
  ])
