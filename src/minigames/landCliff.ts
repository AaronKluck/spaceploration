import {
  BackSide,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import type { World } from '../content/places'
import { Debris } from '../world/effects'
import { grit, paint, solid } from '../world/paint'
import { boulder, bumps } from '../world/terrain'
import { COLUMNS, ROW, STONE, stonesOf, type Maze, type Spot, type Stone } from './landMaze'
import { RING } from './landScenery'

const CLIFF = { wide: 56, behind: -2.4 }
const LIGHT_GAP = 1.1

/** The cliff he climbs down: ledges, walls, the light above the ring, and lights that give away the route. */
export class Cliff {
  readonly group = new Group()
  private readonly pieces = new Debris(7, null)
  private readonly beam = lightBeam()
  private readonly lights = new Group()

  constructor(
    private readonly maze: Maze,
    private readonly world: World,
  ) {
    this.beam.position.x = COLUMNS[maze.ring]
    this.group.add(cliffFace(maze.rows * ROW, world), stoneMesh(stonesOf(maze), world.rock), this.beam, this.lights)
  }

  /** Chips of rock and lost fuel cells fly off. */
  knock(x: number, y: number, cells: number): void {
    for (let i = 0; i < 6; i++) this.throwPiece(new Mesh(boulder(), paint(this.world.rock, 'rock')), 0.3, x, y)
    for (let i = 0; i < cells; i++) this.throwPiece(solid(new CylinderGeometry(0.5, 0.5, 0.9, 20), '#5fc256'), 0.7, x, y)
  }

  showWay(spots: Spot[]): void {
    this.lights.clear()
    const from = this.maze.route[0]
    spots.forEach((spot, i) => this.lights.add(...lightsBetween(middleOf(i ? spots[i - 1] : from), middleOf(spot))))
  }

  /** He made it, so the lights go out. */
  finish(): void {
    this.beam.visible = this.lights.visible = false
  }

  update(dt: number): void {
    this.pieces.update(dt)
  }

  private throwPiece(piece: Mesh, size: number, x: number, y: number): void {
    piece.scale.setScalar(size)
    piece.position.set(x, y, 1)
    this.group.add(piece)
    this.pieces.add(piece, new Vector3(MathUtils.randFloatSpread(7), MathUtils.randFloat(2, 6), MathUtils.randFloat(2, 5)), 6)
  }
}

const middleOf = ({ col, level }: Spot): Vector3 => new Vector3(COLUMNS[col], level * ROW + ROW * 0.42, 0.6)

function lightsBetween(from: Vector3, to: Vector3): Mesh[] {
  const count = Math.round(from.distanceTo(to) / LIGHT_GAP)
  return Array.from({ length: count }, (_, i) => {
    const light = new Mesh(new SphereGeometry(0.28, 16, 12), new MeshBasicMaterial({ color: '#2fb4ff' }))
    light.position.lerpVectors(from, to, (i + 1) / count)
    return light
  })
}

/** All the stones together, since there can be a hundred. */
function stoneMesh(stones: Stone[], color: string): InstancedMesh {
  const mesh = new InstancedMesh(boulder(), paint(color, 'rock'), stones.length)
  const o = new Object3D()
  stones.forEach(({ x, y }, i) => {
    o.position.set(x, y, 0)
    o.rotation.set(Math.random() * 7, Math.random() * 7, Math.random() * 7)
    o.scale.setScalar(STONE * 2 * MathUtils.randFloat(1.1, 1.25))
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  })
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A rough wall of rock. Beside the way down, it slopes to the ground like a hill. */
function cliffFace(top: number, { ground, rock }: World): Mesh {
  const tall = top + 4
  const shape = new PlaneGeometry(CLIFF.wide, tall, 180, 90).translate(0, tall / 2 - 1.5, 0)
  const p = shape.getAttribute('position')
  const colors = new Float32Array(p.count * 3)
  const [light, dark, c] = [new Color(ground), new Color(rock), new Color()]
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i), p.getY(i)]
    const n = bumps(x * 0.22, y * 0.3, 3)
    const beside = Math.max(0, Math.abs(x) - 9.5)
    const shoulder = Math.exp(-((beside / 9) ** 2)) * (1 + bumps(x * 0.35, 1, 5) * Math.min(0.5, beside * 0.1))
    const overTop = Math.max(0, y - top + 0.5 + n)
    p.setY(i, y < 0 ? y : y * shoulder)
    p.setZ(i, CLIFF.behind + n * 0.8 - overTop ** 2 - beside * 0.5)
    // Layers of rock, like in a real cliff.
    c.copy(dark).lerp(light, 0.35 + 0.3 * Math.sin(y * 1.9 + n * 2.4)).multiplyScalar(0.72).toArray(colors, i * 3)
  }
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const mesh = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, bumpMap: tiled(grit()), bumpScale: 4, roughness: 0.97 }))
  mesh.receiveShadow = true
  return mesh
}

function tiled(texture: CanvasTexture): CanvasTexture {
  const copy = texture.clone()
  copy.repeat.set(6, 8)
  return copy
}

/** A light above the ring. Only its far side is drawn, so it never covers the lander. */
function lightBeam(): Mesh {
  const tall = ROW - 1
  const shape = new CylinderGeometry(RING * 0.8, RING * 0.8, tall, 48, 1, true).translate(0, tall / 2, 0)
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: BackSide,
    uniforms: { color: { value: new Color('#ffd23c') } },
    vertexShader: `varying vec2 vUv; varying vec3 vNormal2, vEye;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vUv = uv; vNormal2 = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }`,
    // Soft at the sides, and fading out toward the top.
    fragmentShader: `uniform vec3 color; varying vec2 vUv; varying vec3 vNormal2, vEye;
      void main() {
        float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
        gl_FragColor = vec4(color, 0.8 * pow(facing, 1.2) * (1.0 - vUv.y));
        #include <colorspace_fragment>
      }`,
  })
  return new Mesh(shape, material)
}
