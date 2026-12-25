import {
  CanvasTexture,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  MeshPhysicalMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { once } from '../core/once'
import { COLORS, grain, paint, solid } from './paint'
import { robot } from './robot'

/** A striped parachute. Attach it so y = 0 is where the strings meet. */
export function parachute(): Group {
  const g = new Group()
  const wedges = 12
  const size = (Math.PI * 2) / wedges
  const cloth = [COLORS.white, COLORS.red].map(
    (color) => new MeshPhysicalMaterial({ color, roughness: 0.75, side: DoubleSide, bumpMap: grain(), bumpScale: 1.5, sheen: 0.4 }),
  )
  for (let i = 0; i < wedges; i++) {
    const wedge = new SphereGeometry(1.3, 12, 20, i * size, size, 0, Math.PI / 2.3)
    const p = wedge.getAttribute('position')
    // Cloth puffs out between the seams.
    for (let j = 0; j < p.count; j++) {
      const across = (j % 13) / 12
      const down = Math.floor(j / 13) / 20
      const puff = 1 + Math.sin(across * Math.PI) * 0.07 * down
      p.setXYZ(j, p.getX(j) * puff, p.getY(j) * (1 + (puff - 1) * 0.4), p.getZ(j) * puff)
    }
    wedge.computeVertexNormals()
    const panel = solid(wedge, cloth[i % 2])
    panel.position.y = 1
    g.add(panel)
  }
  for (let i = 0; i < 8; i++) {
    const rope = solid(new CylinderGeometry(0.007, 0.007, 1.95, 5).translate(0, 0.975, 0), paint('#d9d6cc', 'cloth'))
    rope.rotation.order = 'YXZ'
    rope.rotation.set(0, (i / 8) * Math.PI * 2, -0.68)
    g.add(rope)
  }
  return g
}

/** Who explores the ground: the astronaut, or a robot where no person could survive. */
export const explorer = (who?: 'robot'): Group => (who === 'robot' ? robot() : astronaut())

/** A little astronaut, about 0.9 tall, standing on y = 0. */
function astronaut(): Group {
  const g = new Group()
  const suit = paint('#eceae4', 'cloth')
  const trim = paint(COLORS.metal, 'metal')
  const visor = new MeshPhysicalMaterial({ color: '#d99a2b', metalness: 1, roughness: 0.12 })
  g.add(
    solid(new CapsuleGeometry(0.15, 0.14, 8, 24).scale(1.1, 1, 0.85).translate(0, 0.4, 0), suit),
    solid(new RoundedBoxGeometry(0.3, 0.36, 0.15, 5, 0.05).translate(0, 0.45, -0.17), paint('#d5d6da')),
    solid(new TorusGeometry(0.13, 0.022, 12, 36).rotateX(Math.PI / 2).translate(0, 0.575, 0), trim),
    solid(new SphereGeometry(0.18, 40, 28).translate(0, 0.71, 0), paint(COLORS.white)),
    solid(new SphereGeometry(0.155, 36, 24).scale(1, 0.8, 0.62).translate(0, 0.71, 0.1), visor),
    solid(new RoundedBoxGeometry(0.16, 0.1, 0.04, 3, 0.015).translate(0, 0.44, 0.13), paint('#cfd2d8')),
    solid(new RoundedBoxGeometry(0.03, 0.03, 0.02, 2, 0.006).translate(-0.04, 0.45, 0.153), paint(COLORS.red)),
    solid(new RoundedBoxGeometry(0.03, 0.03, 0.02, 2, 0.006).translate(0.01, 0.45, 0.153), paint(COLORS.blue)),
  )
  for (const side of [-1, 1]) {
    const arm = new Group()
    arm.add(
      solid(new CapsuleGeometry(0.058, 0.17, 6, 18), suit),
      solid(new TorusGeometry(0.057, 0.013, 8, 24).rotateX(Math.PI / 2).translate(0, 0.02, 0), paint(COLORS.red)),
      solid(new SphereGeometry(0.058, 18, 14).translate(0, -0.15, 0), paint('#5b616e', 'cloth')),
    )
    arm.position.set(side * 0.225, 0.42, 0.02)
    arm.rotation.z = side * 0.42
    const leg = solid(new CapsuleGeometry(0.075, 0.12, 6, 18), suit)
    leg.position.set(side * 0.085, 0.17, 0)
    const boot = solid(new RoundedBoxGeometry(0.14, 0.09, 0.21, 4, 0.035), paint('#5b616e', 'cloth'))
    boot.position.set(side * 0.085, 0.045, 0.025)
    g.add(arm, leg, boot)
  }
  return g
}

/** A soft cloud to fly past. It always faces us. */
export function cloud(): Sprite {
  const sprite = new Sprite(once('cloud', () => new SpriteMaterial({ map: paintCloud(), depthWrite: false, opacity: 0.92, fog: false })))
  sprite.scale.set(6, 3, 1)
  return sprite
}

function paintCloud(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const c = canvas.getContext('2d')!
  const chance = (i: number) => Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1
  // Blue-gray underneath first, then bright tops.
  for (const [color, lift, count] of [['176, 194, 220', 0, 90], ['255, 255, 255', 14, 130]] as const) {
    for (let i = 0; i < count; i++) {
      const across = chance(i + lift) * 2 - 1
      const x = 256 + across * 175
      const tall = 78 * (1 - across * across)
      const y = 168 - lift - chance(i * 3 + 1) * tall
      const r = 22 + chance(i * 7 + 2) * 34 * (1 - Math.abs(across) * 0.6)
      const soft = c.createRadialGradient(x, y, 0, x, y, r)
      soft.addColorStop(0, `rgba(${color}, 0.34)`)
      soft.addColorStop(1, `rgba(${color}, 0)`)
      c.fillStyle = soft
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
