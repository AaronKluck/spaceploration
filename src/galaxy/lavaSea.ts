import { Color, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from 'three'
import { once } from '../core/once'
import { bakeFlat } from '../world/bake'
import { clock, edit } from '../world/shading'

/** Plates of cooled skin with bright cracks between them. It repeats without a seam: red is how far a crack is, and green is a number for each plate. */
const skin = (): Texture =>
  once('lava-skin', () =>
    bakeFlat(
      `
      vec2 p = at * 9.0;
      p += vec2(wrapped(at * 5.0, 5.0, 1.0), wrapped(at * 5.0, 5.0, 7.0)) * 0.9 + vec2(wrapped(at * 20.0, 20.0, 3.0), wrapped(at * 20.0, 20.0, 5.0)) * 0.16;
      vec2 cell = floor(p);
      float near = 9.0, next = 9.0, name = 0.0;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
        vec2 c = cell + vec2(i, j);
        vec3 k = vec3(mod(c, 9.0), 2.0);
        float far = length(c + 0.15 + 0.7 * vec2(hash(k), hash(k + 11.0)) - p);
        if (far < near) { next = near; near = far; name = hash(k + 23.0); } else if (far < next) next = far;
      }
      result = vec4(next - near, name, wrapped(at * 8.0, 8.0, 9.0), 1.0);`,
      {
        data: true,
        head: `float wrapped(vec2 p, float n, float z) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(vec3(mod(i, n), z)), hash(vec3(mod(i + vec2(1, 0), n), z)), f.x), mix(hash(vec3(mod(i + vec2(0, 1), n), z)), hash(vec3(mod(i + vec2(1, 1), n), z)), f.x), f.y);
        }`,
      },
    ),
  )

export interface SeaLook {
  /** From the hottest to the coolest. */
  hot: string
  warm: string
  crust: string
}

/** A sea of melted rock. Its skin cools in plates, sinks, and melts again. */
export class LavaSea {
  readonly mesh: Mesh
  /** From 0, all melted, to 1, all frozen over. */
  readonly frozen = { value: 0.35 }

  constructor(look: SeaLook = { hot: '#ffc93a', warm: '#ff5410', crust: '#6a1540' }, width = 160) {
    const colors = Object.fromEntries(Object.entries(look).map(([name, color]) => [name, { value: new Color(color) }]))
    const material = edit(new MeshBasicMaterial(), 'lava-sea', {
      uniforms: { skin: { value: skin() }, clock, frozen: this.frozen, ...colors },
      vertex: ['varying vec3 vPlace;', 'vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;'],
      // Baked pictures don't repeat by themselves.
      head: `varying vec3 vPlace; uniform sampler2D skin; uniform float clock, frozen; uniform vec3 hot, warm, crust;
        vec3 skinAt(vec2 p) { return textureGrad(skin, fract(p), dFdx(p), dFdy(p)).rgb; }`,
      color: `
        vec2 p = vPlace.xz * 0.075;
        vec3 slow = skinAt(p * 0.37 + clock * vec2(0.0015, 0.001));
        vec3 plate = skinAt(p + (slow.b - 0.5) * 0.09 + clock * vec2(0.0022, 0.0012));
        // Every plate freezes and melts at its own time.
        float age = sin(clock * 0.22 + plate.g * 6.2832) * 0.5 + 0.5;
        float cold = smoothstep(1.0 - frozen - 0.22, 1.0 - frozen + 0.22, age);
        float solid = smoothstep(0.03, 0.2 + 0.25 * (1.0 - cold), plate.r) * cold;
        vec3 melt = mix(warm, hot, smoothstep(0.35, 0.85, slow.b * 0.55 + plate.b * 0.45 + (1.0 - smoothstep(0.0, 0.16, plate.r)) * 0.3));
        diffuseColor.rgb = mix(melt, crust * (0.75 + plate.b * 0.6), solid);`,
    })
    this.mesh = new Mesh(new PlaneGeometry(width, width).rotateX(-Math.PI / 2), material)
  }
}
