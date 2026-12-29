import { AdditiveBlending, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OctahedronGeometry, PlaneGeometry, RingGeometry, Sprite, SpriteMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { drum, paint, solid } from '../world/paint'
import { explorer } from '../world/props'
import { clock, edit } from '../world/shading'

/** How high the floor is. */
export const TOP = 0.1
/** One for every kind of plate and gate. They have different shapes, too. */
export const TINTS = ['#2ff0a0', '#ff5fd0']
const SIDES = [40, 3]

const flat = (name: string, color: string, make: () => BufferGeometry, opacity = 1): Mesh => {
  const mesh = new Mesh(once(`echo-${name}`, make), once(`echo-mark-${color}-${opacity}`, () => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false })))
  mesh.renderOrder = 3
  return mesh
}

/** A shape to stand on, or for the front of a gate. */
const sign = (color: number, size: number, isHollow = false): BufferGeometry => {
  const turn = color ? Math.PI / 2 : 0
  return isHollow ? new RingGeometry(size * 0.72, size, SIDES[color], 1, turn) : new CircleGeometry(size, SIDES[color], turn)
}

export const floorTile = (): Mesh => solid(once('echo-tile', () => new RoundedBoxGeometry(1.2, 0.2, 1.2, 4, 0.07)), paint('#5a6391', 'frost'))

/** Joins two tiles, so that he sees where he can walk. */
export const joint = (): Mesh => solid(once('echo-joint', () => new RoundedBoxGeometry(0.2, 0.1, 0.62, 2, 0.03)), paint('#8f97c4', 'metal'))

export interface Glowing {
  group: Group
  /** 0 is off, and 1 is on. */
  light(power: number): void
}

/** A button on the floor. It goes down and lights up while somebody stands on it. */
export function plateModel(color: number): Glowing {
  const group = new Group()
  const tint = new Color(TINTS[color])
  const glow = new MeshBasicMaterial({ color: tint, toneMapped: false })
  const button = solid(once(`echo-plate-${color}`, () => (color ? new CylinderGeometry(0.5, 0.54, 0.12, 3).rotateY(Math.PI) : drum(0.42, -0.06, 0.06, 0.03))), paint('#dfe4ff'))
  const top = new Mesh(once(`echo-sign-${color}`, () => sign(color, color ? 0.4 : 0.32).rotateX(-Math.PI / 2)), glow)
  top.position.y = 0.065
  button.add(top)
  group.add(button)
  return {
    group,
    light(power) {
      button.position.y = TOP + 0.05 - power * 0.05
      glow.color.copy(tint).multiplyScalar(0.6 + power * 0.5)
    },
  }
}

/** Two posts with a curtain of light between them. It is open when the light is gone. */
export function gateModel(color: number): Glowing & { count: Sprite } {
  const group = new Group()
  const posts = solid(
    once('echo-posts', () => mergeGeometries([-1, 1].flatMap((side) => [new RoundedBoxGeometry(0.16, 1.12, 0.22, 3, 0.05).translate(side * 0.52, 0.56, 0), new RoundedBoxGeometry(0.24, 0.16, 0.32, 3, 0.05).translate(side * 0.52, 0.08, 0)]))),
    paint('#dfe4ff'),
  )
  const tint = new Color(TINTS[color])
  const lamps = new MeshBasicMaterial({ color: tint, toneMapped: false })
  const tips = new Mesh(once('echo-tips', () => mergeGeometries([-1, 1].map((side) => new RoundedBoxGeometry(0.18, 0.12, 0.24, 3, 0.04).translate(side * 0.52, 1.14, 0)))), lamps)
  const curtain = new Mesh(once('echo-curtain', () => new PlaneGeometry(0.9, 1, 1, 1).translate(0, 0.5, 0)), veil(tint))
  const mark = new Mesh(once(`echo-mark-${color}`, () => sign(color, 0.24)), new MeshBasicMaterial({ color: '#ffffff', transparent: true, side: DoubleSide, depthWrite: false }))
  mark.position.set(0, 0.52, 0.01)
  mark.renderOrder = 5
  group.add(posts, tips, curtain, mark)
  group.position.y = TOP
  const count = numberSprite()
  count.position.y = 1.62
  group.add(count)
  return {
    group,
    count,
    light(power) {
      curtain.scale.y = Math.max(0.001, 1 - power)
      curtain.visible = power < 0.98
      mark.material.opacity = 1 - power
      mark.visible = curtain.visible
      lamps.color.copy(tint).multiplyScalar(0.6 + power * 0.5)
    },
  }
}

const veil = (tint: Color): MeshPhysicalMaterial =>
  edit(new MeshPhysicalMaterial({ color: '#000000', emissive: tint, emissiveIntensity: 0.9, transparent: true, opacity: 0.62, side: DoubleSide, depthWrite: false }), 'echo-veil', {
    vertex: ['varying vec3 vPart;', 'vPart = position;'],
    head: 'varying vec3 vPart; uniform float clock;',
    uniforms: { clock },
    color: 'totalEmissiveRadiance *= 0.75 + 0.35 * sin(vPart.y * 34.0 - clock * 5.0);',
  })

// ---------- How many steps until an echo opens a gate ----------

const number = (n: number): CanvasTexture =>
  once(`echo-number-${n}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!
    c.fillStyle = '#ffd873'
    c.beginPath()
    c.arc(64, 64, 58, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#2b1d57'
    c.font = 'bold 84px Andika, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(`${n}`, 64, 70)
    return new CanvasTexture(canvas)
  })

function numberSprite(): Sprite {
  const sprite = new Sprite(new SpriteMaterial({ depthTest: false, toneMapped: false }))
  sprite.scale.setScalar(0.62)
  sprite.renderOrder = 8
  sprite.visible = false
  return sprite
}

export function showNumber(sprite: Sprite, n: number | undefined): void {
  sprite.visible = !!n
  if (!n) return
  sprite.material.map = number(n)
  sprite.material.needsUpdate = true
}

// ---------- He, his echo, and where he is going ----------

/** The same astronaut, but only made of golden light. One single shape, so it is quick to draw. */
export function ghostModel(): Group {
  const shape = once('echo-ghost', () => {
    const parts: BufferGeometry[] = []
    const him = explorer()
    him.updateMatrixWorld(true)
    him.traverse((part) => {
      if (!(part instanceof Mesh)) return
      const whole = (part.geometry as BufferGeometry).clone().applyMatrix4(part.matrixWorld)
      const one = whole.index ? whole.toNonIndexed() : whole
      for (const name of Object.keys(one.attributes)) if (name !== 'position' && name !== 'normal') one.deleteAttribute(name)
      parts.push(one)
    })
    return mergeGeometries(parts)
  })
  const look = once('echo-ghost-look', () =>
    edit(new MeshPhysicalMaterial({ color: '#7a4300', emissive: '#ff9d14', transparent: true, opacity: 0.8, roughness: 0.6 }), 'echo-ghost', {
      uniforms: { clock },
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: 'varying vec3 vPart; uniform float clock;',
      color: `
        float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
        totalEmissiveRadiance *= 0.8 + pow(rim, 1.8) * 1.3 + 0.12 * sin(vPart.y * 40.0 - clock * 4.0);`,
    }),
  )
  const mesh = new Mesh(shape, look)
  mesh.renderOrder = 4
  return new Group().add(mesh)
}

/** Where his echo will walk next. */
export const trailDot = (): Mesh => flat('dot', '#ffc94d', () => new CircleGeometry(0.14, 20).rotateX(-Math.PI / 2), 0.95)
export const ringMark = (): Mesh => flat('ring', '#ffffff', () => new RingGeometry(0.44, 0.51, 40).rotateX(-Math.PI / 2), 0.9)
export const goodMark = (): Mesh => flat('good', '#ffe14a', () => new RingGeometry(0.4, 0.55, 40).rotateX(-Math.PI / 2))

/** What he has to get to: a crystal full of light. */
export function crystalModel(): Group {
  const group = new Group()
  const gem = solid(once('echo-gem', () => new OctahedronGeometry(0.34).scale(0.8, 1.35, 0.8)), once('echo-gem-look', () => new MeshPhysicalMaterial({ color: '#bfeaff', emissive: '#4fb8ff', emissiveIntensity: 0.9, roughness: 0.1, clearcoat: 1, flatShading: true })))
  gem.position.y = 0.85
  const halo = new Mesh(
    once('echo-halo', () => new CylinderGeometry(0.5, 0.42, 1.7, 32, 1, true).translate(0, 0.85, 0)),
    edit(new MeshBasicMaterial({ color: '#7fd0ff', transparent: true, opacity: 0.5, blending: AdditiveBlending, side: DoubleSide, depthWrite: false }), 'echo-halo', {
      vertex: ['varying float vHigh;', 'vHigh = position.y;'],
      head: 'varying float vHigh;',
      color: 'diffuseColor.a *= pow(1.0 - vHigh / 1.7, 2.0);',
    }),
  )
  const foot = solid(once('echo-foot', () => drum(0.46, 0, 0.08, 0.03)), paint('#7f8fd0'))
  group.add(gem, halo, foot)
  group.position.y = TOP
  group.userData.gem = gem
  return group
}
