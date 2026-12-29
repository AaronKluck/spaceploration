import { AdditiveBlending, BoxGeometry, CanvasTexture, ConeGeometry, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, SphereGeometry, type PerspectiveCamera, type Scene } from 'three'
import { once } from '../core/once'
import { WarpShip } from '../galaxy/warpShip'
import { solid } from '../world/paint'
import { sceneIn, type Sky } from '../world/sky'

/** A hill at night, with a little house and the ship. The sky above it stays free for his stars. */
export class HomeNight {
  readonly scene: Scene
  readonly ship = new WarpShip()
  private readonly sky: Sky
  /** All of it is at the bottom of the picture, on every screen. */
  private readonly ground = new Group()

  constructor(private readonly camera: PerspectiveCamera) {
    const { scene, sky } = sceneIn('space', 90)
    this.scene = scene
    this.sky = sky
    this.scene.environmentIntensity = 0.25
    // Less colorful gas than out in space, and all the stars.
    const [gas] = sky.mesh.children as Mesh<SphereGeometry, MeshBasicMaterial>[]
    gas.material.color.set('#5a5f8c')
    const moonlight = new DirectionalLight('#b4c8ff', 1.5)
    moonlight.position.set(-4, 6, 7)
    this.ship.group.scale.setScalar(0.42)
    this.ship.group.position.set(-1.5, 0.95, 0.5)
    this.ground.add(hill(0, -7.4, 0, 8, '#1f3d3a'), hill(-9, -9.6, -4, 11, '#1a2f45'), hill(10, -10, -5, 11.6, '#1a2f45'), house(), ...trees(), this.ship.group)
    this.scene.add(this.ground, glow(), moonlight, new HemisphereLight('#7f93e8', '#22304a', 0.9))
  }

  update(t: number, dt: number): void {
    this.camera.fov = 36
    this.camera.rotation.set(0, 0, 0)
    this.camera.position.set(0, 0, 11)
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    const half = Math.tan(MathUtils.degToRad(18)) * 11
    const small = Math.min(1, 0.45 + this.camera.aspect * 0.4)
    this.ground.scale.setScalar(small)
    this.ground.position.y = -half + 0.75 * half * 0.42
    this.ship.update(dt, 0.12)
    this.sky.mesh.rotation.z = t * 0.004
  }
}

function hill(x: number, y: number, z: number, size: number, color: string): Mesh {
  const mesh = solid(once(`night-hill-${size}`, () => new SphereGeometry(size, 64, 40)), color)
  mesh.position.set(x, y, z)
  return mesh
}

function house(): Group {
  const group = new Group()
  const walls = solid(once('home-walls', () => new BoxGeometry(0.9, 0.62, 0.7)), '#e9d3b0')
  walls.position.y = 0.31
  const roof = solid(once('home-roof', () => new ConeGeometry(0.78, 0.5, 4).rotateY(Math.PI / 4)), '#b5453a')
  roof.position.y = 0.87
  const lit = once('home-window', () => new MeshBasicMaterial({ color: '#ffd673' }))
  const windows = [-0.22, 0.22].map((x) => {
    const pane = new Mesh(once('home-pane', () => new PlaneGeometry(0.2, 0.22)), lit)
    pane.position.set(x, 0.34, 0.356)
    return pane
  })
  group.add(walls, roof, ...windows)
  group.position.set(1.7, 0.36, 0.2)
  group.rotation.y = -0.3
  return group
}

const trees = (): Group[] =>
  [[2.9, 0.02, -0.4, 1], [3.5, -0.2, 0.1, 0.75], [0.7, 0.5, -0.7, 0.8], [-3.3, -0.05, -0.3, 0.95]].map(([x, y, z, size]) => {
    const tree = new Group()
    for (const [i, wide] of [0.42, 0.33, 0.23].entries()) {
      const part = solid(once(`home-tree-${i}`, () => new ConeGeometry(wide, 0.55, 20)), '#1d5a48')
      part.position.y = 0.3 + i * 0.3
      tree.add(part)
    }
    tree.position.set(x, y, z)
    tree.scale.setScalar(size)
    return tree
  })

/** A bit of light above the ground, as if the Sun had just gone down. */
function glow(): Mesh {
  const map = once('home-dusk', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 128
    const c = canvas.getContext('2d')!
    const paint = c.createLinearGradient(0, 128, 0, 0)
    paint.addColorStop(0, '#4457b4')
    paint.addColorStop(0.35, '#1d2866')
    paint.addColorStop(0.65, '#0b102e')
    paint.addColorStop(1, '#000000')
    c.fillStyle = paint
    c.fillRect(0, 0, 4, 128)
    return new CanvasTexture(canvas)
  })
  const mesh = new Mesh(new PlaneGeometry(90, 14), new MeshBasicMaterial({ map, blending: AdditiveBlending, transparent: true, depthWrite: false }))
  mesh.position.set(0, -1.6, -12)
  return mesh
}
