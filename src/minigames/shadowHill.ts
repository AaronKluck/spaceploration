import { Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3, type BufferGeometry } from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { seats } from '../galaxy/duskMoon'
import { Glimmers } from '../galaxy/glimmer'
import { Pagoda } from '../galaxy/pagoda'
import { drum, grain, grit, paint, solid } from '../world/paint'
import { edit, NOISE } from '../world/shading'
import { boulder, bumps, roughen, stones, terrain } from '../world/terrain'
import type { Slab } from './shadowPlaces'

/** The hill falls off this far behind the middle, and the sand is this far below the top of the stones. */
const [CREST, SAND] = [4.7, 0.26]
/** Sideways and toward us, from the middle of the hill, how many roofs, and size. */
type Tree = [x: number, z: number, roofs: number, size: number]
type Rock = [x: number, z: number, size: number]
const WIDE: { trees: Tree[]; rocks: Rock[] } = {
  trees: [[-7.4, -1.6, 4, 0.8], [-9, 1.6, 3, 0.95], [4.3, -3.9, 3, 0.75], [11.6, -1.9, 4, 0.8]],
  rocks: [[-6.3, 2.6, 1.7], [-4.9, 4.4, 0.95], [-5.4, -2.6, 1.1], [11.3, 1.6, 1.4]],
}
const TALL: { trees: Tree[]; rocks: Rock[] } = {
  trees: [[-5.2, -4.6, 4, 0.95], [5.3, -4.4, 3, 1.1], [-6.4, -1, 3, 1]],
  rocks: [[-4.7, 3, 1.5], [4.9, 2.2, 1.2], [3.7, -5, 1.2]],
}

/** The sandy hill that the puzzle stands on, with black trees, and wild glimmers on the rocks. */
export class ShadowHill {
  readonly group = new Group()
  private readonly slabs = [slab(), slab()]
  private readonly rings = { value: [new Vector2(), new Vector2()] }
  private readonly reach = { value: [new Vector2(1, 1), new Vector2(1, 1)] }
  private around = new Group()
  private trees: Pagoda[] = []
  private glimmers?: Glimmers

  constructor() {
    this.group.add(sand(this.rings, this.reach), ...this.slabs)
  }

  place(slabs: Slab[], isTall: boolean): void {
    slabs.forEach(({ at, wide, deep }, i) => {
      this.slabs[i].position.copy(at)
      this.slabs[i].scale.set(wide, 1, deep)
      this.rings.value[i].set(at.x, at.z)
      this.reach.value[i].set(wide, deep)
    })
    this.grow(isTall ? TALL : WIDE, slabs)
  }

  private grow({ trees, rocks }: typeof WIDE, slabs: Slab[]): void {
    this.around.removeFromParent()
    this.around = new Group()
    this.trees = trees.map(plant)
    const stands = rocks.map(layRock)
    this.glimmers = new Glimmers(stands.flatMap((rock, i) => seats(rock, rocks[i][2])))
    this.around.add(...this.trees.map(({ group }) => group), ...stands, this.glimmers.group, pebbles(slabs))
    this.group.add(this.around)
  }

  /** `night` is 1 when both suns are down. Only then do the wild ones wake up. */
  update(dt: number, night: number): void {
    this.trees.forEach((tree) => tree.update(dt))
    this.glimmers?.dark.fill(night > 0.6 ? 1 : 0)
    this.glimmers?.update(dt)
  }

  cheer(): void {
    this.trees.forEach((tree) => tree.shake())
  }
}

function plant([x, z, roofs, size]: Tree): Pagoda {
  const tree = new Pagoda(roofs)
  tree.group.position.set(x, heightOf(x, z) - 0.1, z)
  tree.group.rotation.y = x * 3
  tree.group.scale.setScalar(size)
  return tree
}

function layRock([x, z, size]: Rock): Mesh {
  const rock = solid(boulder(quality.light ? 5 : 9), paint('#5b4a6b', 'rock'))
  rock.position.set(x, heightOf(x, z) + size * 0.2, z)
  rock.rotation.y = x
  rock.scale.set(size * 1.35, size * 0.9, size)
  return rock
}

function heightOf(x: number, z: number): number {
  const over = Math.max(0, -z - CREST + (x / 11) ** 2 * 1.6 - bumps(x * 0.17, 3, 1) * 0.8)
  return -SAND - 0.4 * over * over
}

/** Flat where the puzzle is. The wind draws rings around the two stones. */
function sand(rings: { value: Vector2[] }, reach: { value: Vector2[] }): Mesh {
  const ground = terrain({ soil: '#f3d9c0', rock: '#cf9fa6', craters: [], hills: () => 0, flat: 13, width: 70, detail: quality.light ? 80 : 140 })
  const p = ground.geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + heightOf(p.getX(i), p.getZ(i)))
  ground.geometry.computeVertexNormals()
  ground.raycast = () => undefined
  ground.material = edit(new MeshStandardMaterial({ vertexColors: true, bumpMap: grit(), bumpScale: 1.6, roughness: 0.96 }), 'shadow-sand', {
    uniforms: { rings, reach },
    vertex: ['varying vec2 vOn;', 'vOn = position.xz;'],
    head: 'varying vec2 vOn; uniform vec2 rings[2], reach[2];',
    color: `
      float far = 99.0; vec2 way = vec2(0.0);
      for (int i = 0; i < 2; i++) {
        vec2 q = (vOn - rings[i]) / reach[i];
        float d = (length(q) - 1.0) * min(reach[i].x, reach[i].y);
        if (d < far) { far = d; way = normalize(q); }
      }
      float wave = sin(far * 15.0 + sin(vOn.x * 1.3) * 0.4) * smoothstep(0.0, 0.15, far) * smoothstep(2.6, 0.8, far);
      diffuseColor.rgb *= 1.0 + wave * dot(way, vec2(-0.7, 0.7)) * 0.16;
      diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(-0.05, 0.3, far));`,
  })
  return ground
}

/** Small stones that lie anywhere but under the puzzle. */
function pebbles(slabs: Slab[]): Mesh {
  const isFree = (at: Vector3): boolean => slabs.every(({ at: middle, wide, deep }) => Math.hypot((at.x - middle.x) / (wide + 0.8), (at.z - middle.z) / (deep + 0.8)) > 1)
  const mesh = stones(quality.light ? 50 : 90, '#8a7391', (at) => {
    do at.set((Math.random() - 0.5) * 30, 0, (Math.random() - 0.45) * 20)
    while (!isFree(at))
    at.y = heightOf(at.x, at.z)
  }, boulder(3))
  mesh.raycast = () => undefined
  return mesh
}

/** A flat round stone, 1 to each side: dark, with pale veins, and polished by the wind. */
function slab(): Mesh {
  const shape = once('shadow-slab', () => level(roughen(drum(1, -0.6, -0.02, 0.06, quality.light ? 48 : 80), 0.03, 3.2)))
  const skin = once('shadow-slab-skin', () =>
    edit(new MeshPhysicalMaterial({ color: '#6d5a92', roughness: 0.5, bumpMap: grain(), bumpScale: 3 }), 'shadow-slab', {
      vertex: ['varying vec3 vStone;', 'vStone = (modelMatrix * vec4(position, 1.0)).xyz;'],
      head: `varying vec3 vStone; ${NOISE}`,
      color: `
        vec3 q = vStone * 0.8 + noise(vStone * 1.7) * 0.9;
        float vein = smoothstep(0.035, 0.0, abs(noise(q) - 0.5)) * noise(vStone * 2.3);
        diffuseColor.rgb *= 0.72 + 0.55 * noise(vStone * 1.1 + 7.0) + 0.16 * noise(vStone * 9.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.68, 0.95), vein * 0.5);
        diffuseColor.rgb += vec3(0.5, 0.45, 0.7) * smoothstep(0.86, 0.95, noise(vStone * 26.0)) * 0.5;`,
    }),
  )
  return solid(shape, skin)
}

/** Flat on top, so that nothing sticks out of the squares. */
function level(shape: BufferGeometry): BufferGeometry {
  const p = shape.getAttribute('position')
  for (let i = 0; i < p.count; i++) if (p.getY(i) > -0.075) p.setY(i, -0.02)
  shape.computeVertexNormals()
  return shape
}
