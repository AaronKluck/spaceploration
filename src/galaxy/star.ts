import { Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, type Object3D, type Texture } from 'three'
import type { Look } from '../content/stops'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { liveHole } from './blackHole'
import { gasCloud, livePulsar } from './crabModels'

/** Some models move by themselves. `flare` goes from 0 to 1, and is there while a star here flashes. */
export type Model = Object3D & { update?: (dt: number, flare: number) => void }

const ball = () => once('galaxy-ball', () => new SphereGeometry(1, 48, 32))

/** A star of radius 1, much quicker to make than a planet: one small picture. */
export function star([dark, middle, bright]: [string, string, string]): Group {
  const material = once(`star-${dark}-${middle}-${bright}`, () => new MeshBasicMaterial({ map: fire(dark, middle, bright), color: new Color(1.05, 1.05, 1.05) }))
  const group = new Group()
  group.add(new Mesh(ball(), material), halo(middle, 0.5, 1.7, false))
  return group
}

const fire = (dark: string, middle: string, bright: string): Texture =>
  bakeBall(
    `
    vec3 swirl = d * 4.0 + (fbm(d * 3.0) - 0.5) * 2.4;
    float cells = fbm(swirl * 2.6) * 0.6 + fbm(d * 30.0) * 0.4;
    result.rgb = mix(mix(dark, middle, smoothstep(0.3, 0.55, cells)), bright, smoothstep(0.52, 0.74, cells));`,
    { width: 512, head: 'uniform vec3 dark, middle, bright;', uniforms: { dark: { value: new Color(dark) }, middle: { value: new Color(middle) }, bright: { value: new Color(bright) } } },
  )

/** A gray ball with lines, like an empty map: nobody has seen what is on it. */
function unseen(): Mesh {
  const material = once('unseen-planet', () => new MeshPhysicalMaterial({ map: grid('#8d93a6', '#d9deee', 1), roughness: 0.8 }))
  return new Mesh(ball(), material)
}

/** Only the lines, so that he can look right through it. */
function maybe(): Mesh {
  const material = once('maybe-planet', () => new MeshBasicMaterial({ map: grid('#ffd23e', '#ffd23e', 0.08), transparent: true, side: DoubleSide, depthWrite: false }))
  return new Mesh(ball(), material)
}

const grid = (fill: string, line: string, see: number): Texture =>
  bakeBall(
    `
    float up = abs(fract(at.y * 6.0) - 0.5), round = abs(fract(at.x * 12.0) - 0.5);
    float on = max(smoothstep(0.455, 0.475, up), smoothstep(0.455, 0.475, round));
    result = vec4(mix(fill, line, on), mix(see, 1.0, on));`,
    { width: 512, head: 'uniform vec3 fill, line; uniform float see;', uniforms: { fill: { value: new Color(fill) }, line: { value: new Color(line) }, see: { value: see } } },
  )

const MODELS = { pulsar: livePulsar, cloud: gasCloud, blackHole: liveHole }

export function thingModel(look: Look): Model {
  if (look.kind === 'star') return look.model ? MODELS[look.model]() : star(look.colors)
  return look.kind === 'unseen' ? unseen() : maybe()
}
