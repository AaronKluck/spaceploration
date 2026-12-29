import { BoxGeometry, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry, type BufferGeometry, type Color, type Material } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { edit } from '../world/shading'

const ball = (r: number, x: number, y: number, z: number, [a, b, c] = [1, 1, 1]): BufferGeometry => new SphereGeometry(r, 40, 28).scale(a, b, c).translate(x, y, z)
const both = (make: (side: number) => BufferGeometry): BufferGeometry[] => [make(-1), make(1)]

const BODY = (): BufferGeometry[] => [
  ball(0.6, 0, 0, -0.05, [1, 0.82, 1.18]),
  ball(0.42, 0, 0.12, 0.3, [1, 1, 0.9]),
  new ConeGeometry(0.34, 0.6, 28).scale(1, 1, 0.5).rotateX(-0.85).translate(0, 0.3, -0.72),
  ...both((side) => ball(0.34, side * 0.53, 0.06, -0.12, [0.36, 0.72, 1.15])),
  ball(0.4, 0, 0.74, 0.24),
]
const ORANGE = (): BufferGeometry[] => [
  ball(0.2, 0, 0.72, 0.64, [1.1, 0.3, 1.05]),
  ball(0.17, 0, 0.64, 0.6, [1, 0.28, 0.95]),
  ...both((side) => new CapsuleGeometry(0.05, 0.22, 4, 12).translate(side * 0.22, -0.58, 0.05)),
  ...both((side) => ball(0.2, side * 0.22, -0.72, 0.16, [0.85, 0.26, 1.2])),
]
const DARK = (): BufferGeometry[] => [...both((side) => ball(0.065, side * 0.17, 0.84, 0.575))]
/** The camera, with a strap from ear to ear. */
const CAMERA = (): BufferGeometry[] => [
  new BoxGeometry(0.3, 0.2, 0.26).translate(0, 1.22, 0.2),
  new CylinderGeometry(0.085, 0.085, 0.12, 64).rotateX(Math.PI / 2).translate(0, 1.22, 0.38),
  new TorusGeometry(0.4, 0.022, 8, 48).translate(0, 0.74, 0.2),
]
const EYES = (): BufferGeometry[] => both((side) => ball(0.02, side * 0.17 + 0.02, 0.87, 0.635))
const DIAL = (): BufferGeometry[] => [new CircleGeometry(0.235, 40).rotateX(-0.12).translate(0, 0.13, 0.725)]
const GOLD = (): BufferGeometry[] => [new TorusGeometry(0.24, 0.035, 12, 48).rotateX(-0.12).translate(0, 0.13, 0.715)]
const GLASS = (): BufferGeometry[] => [new CircleGeometry(0.06, 64).translate(0, 1.22, 0.445)]

const SHINE = 0.6
/** At this much of its light it is all red. With less, it only gets darker. */
const ALL_RED = 0.13

/** How far the picture is pulled apart. All parts of the duck share this. */
interface Pull {
  long: { value: number }
  wave: { value: number }
}

/**
 * A rubber duck with a clock on its chest and a camera on its head, about 2 high. It looks along z, and its feet are at
 * the bottom.
 */
export class Duck {
  readonly group = new Group()
  private readonly pull: Pull = { long: { value: 0 }, wave: { value: 0 } }
  private readonly paints: { material: MeshPhysicalMaterial; own: Color }[] = []
  private readonly ink = new MeshBasicMaterial()
  /** How bright it is. The rest of its light does not get to us. */
  private bright = 1
  private readonly hands = [0.15, 0.09].map((long, i) => new Mesh(new CapsuleGeometry(0.018 + i * 0.007, long, 4, 10).translate(0, long / 2, 0), this.ink))
  private readonly face = new Group()
  private readonly lamp = new MeshBasicMaterial({ color: '#ff3b30', toneMapped: false })

  /** The one that films shows only what its camera can see of it. */
  constructor(hasCamera = true) {
    const parts: [() => BufferGeometry[], Material][] = [
      [BODY, this.paint('#ffc414')], [ORANGE, this.paint('#ff7a1c')], [DIAL, this.paint('#fff8e6')], [GOLD, this.paint('#e08a2c')],
    ]
    if (hasCamera) parts.push([DARK, this.paint('#2a2350')], [EYES, this.paint('#fff8e6')], [CAMERA, this.paint('#2a2350')], [GLASS, this.paint('#66c8ff')])
    for (const [make, material] of parts) this.group.add(new Mesh(mergeGeometries(make().map((part) => (part.index ? part.toNonIndexed() : part))), material))
    this.face.rotation.x = -0.12
    this.face.add(...this.hands)
    this.stretch(0, 0)
    this.light(1)
    const lamp = new Mesh(new SphereGeometry(0.03, 12, 8), this.lamp)
    lamp.position.set(0.1, 1.33, 0.3)
    lamp.visible = hasCamera
    this.group.add(this.face, lamp)
  }

  private paint(color: string): MeshPhysicalMaterial {
    const material = new MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: SHINE, clearcoatRoughness: 0.25, emissive: color, emissiveIntensity: 0.3 })
    this.paints.push({ material, own: material.color.clone() })
    // The feet are pulled harder than the head, so it gets longer from the bottom, and thinner.
    return edit(material, 'duck-noodle', {
      uniforms: { pulled: this.pull.long, wave: this.pull.wave },
      vertex: ['uniform float pulled, wave;', `
        float below = max(0.0, 1.4 - transformed.y);
        transformed.xz /= sqrt(1.0 + pulled * (0.12 + 0.34 * below));
        transformed.y -= pulled * below * below * 0.55;
        transformed.x += sin(transformed.y * 1.1 / (1.0 + pulled * 0.12) + wave) * min(pulled, 2.0) * 0.08 * below;`],
    })
  }

  /** The time on its clock, in turns of the big hand. */
  clock(turns: number): void {
    this.hands[0].rotation.z = -turns * Math.PI * 2
    this.hands[1].rotation.z = (-turns * Math.PI * 2) / 12
    this.lamp.color.setRGB(turns % 0.25 < 0.125 ? 1.4 : 0.15, 0.05, 0.05).multiplyScalar(this.bright)
  }

  /** Its light gets redder, and then darker until nothing is left. 1 is normal, and 0 is gone. */
  light(power: number): void {
    const red = Math.max(ALL_RED, power)
    this.bright = Math.min(1, power / ALL_RED) ** 0.6
    this.ink.color.set('#2b1d57').multiplyScalar(this.bright)
    for (const { material, own } of this.paints) {
      material.color.setRGB(own.r * red ** 0.5, own.g * red ** 1.5, own.b * red ** 2.2).multiplyScalar(this.bright)
      material.emissive.copy(material.color)
      // What it mirrors gets darker too.
      material.specularIntensity = this.bright
      material.clearcoat = SHINE * this.bright
    }
  }

  /** 0 is a normal duck. */
  stretch(long: number, wave: number): void {
    this.pull.long.value = long
    this.pull.wave.value = wave
    // The hands of the clock are not part of the shader above, so they follow the face. It is 1.27 below the top.
    const thin = 1 / Math.sqrt(1 + long * 0.55)
    this.face.position.set(0, 0.13 - long * 0.887, 0.74 * thin)
    this.face.scale.setScalar(thin)
    this.face.visible = long < 0.4
  }
}
