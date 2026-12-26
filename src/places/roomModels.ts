import { CanvasTexture, CatmullRomCurve3, CircleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, Path, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { ALIEN_METAL, shining } from '../world/kuiper/ruinsBuilt'
import { drum, paint, solid } from '../world/paint'
import { latLon } from '../world/worlds'

/** The secret room: the wall with a round hole, what is behind it, and the old model of Earth. */

export const HOLE = 4.12
const DEEP = 15
/** The model stands in the middle of the room. */
export const MODEL_AT = new Vector3(0, -0.35, -8)
export const MODEL_SIZE = 2.1
/** The round table that it stands on. */
const TABLE = 2.75

/** A thick wall with a round hole for the star map, which is the door. */
export function wall(): Group {
  const shape = new Shape().moveTo(-60, -40).lineTo(60, -40).lineTo(60, 40).lineTo(-60, 40).closePath()
  shape.holes.push(new Path().absarc(0, 0, HOLE, 0, Math.PI * 2, true))
  const stone = solid(new ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false, curveSegments: 48 }).translate(0, 0, -1.4), paint('#463a86', 'cloth'))
  const rim = solid(new TorusGeometry(HOLE + 0.22, 0.24, 14, 90), paint(ALIEN_METAL, 'metal'))
  const light = new Mesh(new TorusGeometry(HOLE + 0.62, 0.05, 6, 90), shining('#25d9f0', 0.9))
  return new Group().add(stone, rim, light)
}

/** A round room with a warm light. Curls and spots on the wall are only there to look nice. */
export function room(): Group {
  const inside = new MeshPhysicalMaterial({ color: '#6a4fb8', roughness: 0.9, side: 1 })
  const hall = new Mesh(new CylinderGeometry(9, 9, 16, 48, 1, true).translate(0, 0, -DEEP / 2), inside)
  const roof = new Mesh(new CircleGeometry(9, 48).rotateX(Math.PI / 2).translate(0, 7.8, -DEEP / 2), paint('#2d2260'))
  const floor = solid(new CircleGeometry(9, 48).rotateX(-Math.PI / 2).translate(0, -4.1, -DEEP / 2), '#8f7bd6')
  const lamps = Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (0.12 + (i / 6) * 0.76)
    return new SphereGeometry(0.26, 16, 12).translate(Math.cos(a) * 8.6, 3.6, -DEEP / 2 - Math.sin(a) * 8.6)
  })
  const stand = [drum(1.7, 0, 0.3, 0.08), drum(0.6, 0.3, 1.46, 0.05), drum(TABLE, 1.46, 1.64, 0.06)].map((part) => part.translate(MODEL_AT.x, -4.1, MODEL_AT.z))
  return new Group().add(hall, roof, floor, new Mesh(mergeGeometries(lamps)!, shining('#ffc46b', 1.1)), solid(mergeGeometries(stand)!, paint(ALIEN_METAL, 'metal')))
}

/** All the land in one piece, roughly as it was when the first dinosaurs lived. [latitude, longitude] */
const LAND: [number, number][] = [
  [76, 18], [73, 50], [62, 74], [48, 88], [40, 74], [34, 46], [24, 20], [10, 14], [0, 22], [-9, 38], [-18, 60], [-34, 72], [-44, 96], [-60, 108], [-72, 78],
  [-79, 16], [-74, -40], [-56, -56], [-36, -63], [-15, -58], [2, -56], [10, -66], [26, -72], [42, -66], [56, -52], [66, -26],
]
const ISLANDS: [number, number, number][] = [[14, 82, 9], [30, 96, 6], [-4, 74, 4]]

function earthPicture(): CanvasTexture {
  return once('room-earth', () => {
    const canvas = document.createElement('canvas')
    const [W, H] = [(canvas.width = 1024), (canvas.height = 512)]
    const c = canvas.getContext('2d')!
    const at = ([lat, lon]: readonly [number, number]) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H] as const
    c.fillStyle = '#2b8fd6'
    c.fillRect(0, 0, W, H)
    const land = new Path2D()
    // Wobbles a bit between the corners, so that it looks like a coast.
    LAND.forEach((from, i) => {
      const to = LAND[(i + 1) % LAND.length]
      for (let k = 0; k < 6; k++) {
        const t = k / 6
        const wobble = Math.sin((i * 6 + k) * 2.3) * 1 + Math.sin((i * 6 + k) * 1.1) * 1.2
        const [x, y] = at([from[0] + (to[0] - from[0]) * t + wobble, from[1] + (to[1] - from[1]) * t + wobble])
        if (i + k) land.lineTo(x, y)
        else land.moveTo(x, y)
      }
    })
    land.closePath()
    for (const [lat, lon, size] of ISLANDS) {
      const [x, y] = at([lat, lon])
      land.moveTo(x + size * 2.6, y)
      land.ellipse(x, y, size * 2.6, size * 1.9, 0.6, 0, Math.PI * 2)
    }
    c.lineJoin = 'round'
    c.strokeStyle = '#7fd6ee'
    c.lineWidth = 16
    c.stroke(land)
    c.fillStyle = '#58b04c'
    c.fill(land)
    c.save()
    c.clip(land)
    // Far from the sea it was dry.
    for (const [lat, lon, wide, color] of [[12, -28, 74, '#d9b45c'], [-14, -14, 66, '#d9b45c'], [40, 6, 44, '#c8b85a'], [-46, 10, 60, '#79bd58'], [66, 20, 40, '#79bd58']] as const) {
      const [x, y] = at([lat, lon])
      const soft = c.createRadialGradient(x, y, 0, x, y, wide)
      soft.addColorStop(0, color)
      soft.addColorStop(1, `${color}00`)
      c.fillStyle = soft
      c.fillRect(0, 0, W, H)
    }
    c.restore()
    c.strokeStyle = '#2f7a34'
    c.lineWidth = 3
    c.stroke(land)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    return map
  })
}

const ball = (x: number, y: number, z: number, wide: number, tall = wide, deep = tall): BufferGeometry => new SphereGeometry(1, 18, 12).scale(wide, tall, deep).translate(x, y, z)
const bent = (points: number[][], thick: number): BufferGeometry => new TubeGeometry(new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0))), 14, thick, 8)
const join = (parts: BufferGeometry[]): BufferGeometry => mergeGeometries(parts.map((part) => part.toNonIndexed()))!

/** One unit long, standing on y = 0 and looking to the right. */
const longNeck = (): BufferGeometry =>
  once('room-long-neck', () =>
    join([
      ball(0, 0.36, 0, 0.27, 0.17),
      bent([[0.18, 0.42], [0.36, 0.62], [0.42, 0.86], [0.5, 0.95]], 0.055),
      ball(0.54, 0.95, 0, 0.1, 0.06),
      new ConeGeometry(0.11, 0.62, 10).rotateZ(1.95).translate(-0.46, 0.27, 0),
      ...[[-0.14, -0.09], [-0.14, 0.09], [0.14, -0.09], [0.14, 0.09]].map(([x, z]) => new CylinderGeometry(0.055, 0.06, 0.32, 10).translate(x, 0.16, z)),
    ]),
  )

const runner = (): BufferGeometry =>
  once('room-runner', () =>
    join([
      ball(0, 0.44, 0, 0.2, 0.14),
      bent([[0.12, 0.5], [0.22, 0.62], [0.26, 0.72]], 0.065),
      ball(0.33, 0.76, 0, 0.15, 0.09),
      new ConeGeometry(0.1, 0.56, 10).rotateZ(1.62).translate(-0.4, 0.46, 0),
      ...[-0.08, 0.08].flatMap((z) => [
        new CylinderGeometry(0.06, 0.035, 0.36, 10).translate(0, 0.2, z),
        ball(0.05, 0.03, z, 0.09, 0.03),
        new CylinderGeometry(0.02, 0.02, 0.14, 6).rotateZ(0.7).translate(0.2, 0.42, z),
      ]),
    ]),
  )

type Kind = 'long' | 'runner'
/** On top of the model, where they stand up straight: latitude, longitude, color, size and which way they look. */
const ON_EARTH: [number, number, Kind, string, number, number][] = [
  [68, -24, 'long', '#f59a00', 0.85, 2.2],
  [52, 36, 'runner', '#d0220f', 0.62, 1.2],
]
/** Around it on the table: how far around, color, size and which way they look. */
const ON_TABLE: [number, Kind, string, number, number][] = [
  [0.62, 'long', '#8d5bd0', 1.15, 2.7],
  [1.25, 'runner', '#ff7ab8', 0.7, 0.3],
  [2.0, 'runner', '#f2c230', 0.85, 0.2],
  [2.65, 'long', '#22a89a', 0.95, 0.5],
]

function dinosaur(kind: Kind, color: string, size: number): Mesh {
  const body = solid(kind === 'long' ? longNeck() : runner(), color)
  body.scale.setScalar(size)
  return body
}

/** The old model of Earth, with little dinosaurs on it and around it. Only `earth` turns. */
export function oldEarth(): { group: Group; earth: Mesh; dinosaurs: Mesh[] } {
  const earth = solid(new SphereGeometry(MODEL_SIZE, 64, 40), once('room-earth-paint', () => new MeshPhysicalMaterial({ map: earthPicture(), roughness: 0.5, clearcoat: 0.3 })))
  const riding = ON_EARTH.map(([lat, lon, kind, color, size, turn]) => {
    const body = dinosaur(kind, color, size)
    const up = latLon(lat, lon)
    body.position.copy(up).multiplyScalar(MODEL_SIZE * 0.995)
    body.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up)
    return body.rotateY(turn)
  })
  const standing = ON_TABLE.map(([around, kind, color, size, turn]) => {
    const body = dinosaur(kind, color, size)
    body.position.set(Math.cos(around) * TABLE * 0.86, -MODEL_SIZE - 0.02, Math.sin(around) * TABLE * 0.86)
    return body.rotateY(turn)
  })
  earth.add(...riding)
  const group = new Group().add(earth, ...standing)
  group.position.copy(MODEL_AT)
  return { group, earth, dinosaurs: [...riding, ...standing] }
}
