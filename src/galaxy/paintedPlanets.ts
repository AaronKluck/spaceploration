import { AdditiveBlending, Color, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, type MeshPhysicalMaterialParameters } from 'three'
import type { PaintedLook } from '../content/stops'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { caught, lava, mushballs } from './cancriPlanets'
import { diamond } from './diamond'
import { station } from './farStation'
import { floater } from './floater'
import { pearl } from './pearl'
import { post } from './post'
import { tail } from './tail'
import { airsnow, bulge, lights } from './trappistIces'
import { cooker, flip, forest, shadow } from './trappistRocks'

/** A planet of radius 1, the way it could look. Its +x side always faces its star. */
export interface Painted {
  group: Group
  /** `flare` goes from 0 to 1, and is how much of the star's flare reaches it. */
  update(dt: number, flare: number): void
}

/** Each is made the first time he imagines it. The ideas behind them are in the stop's own file. */
const MAKERS: Record<PaintedLook, () => Painted> = { balloons, magnet, eyeball, lava, caught, mushballs, cooker, shadow, flip, forest, lights, bulge, airsnow, pearl, post, diamond, station }

export const paintedPlanet = (look: PaintedLook): Painted => MAKERS[look]()

export const ball = () => once('painted-ball', () => new SphereGeometry(1, 64, 40))

/** A stormy giant with white water clouds, lightning, animals like balloons, and a moon that has a moon. */
function balloons(): Painted {
  const clouds = `
    float wave = fbm(d * vec3(2.2, 5.0, 2.2)) - 0.5, up = d.y * 6.5 + wave * 3.4;
    vec3 curl = vec3(d.x, d.y * 2.6, d.z) * 2.6 + vec3(fbm(d * 4.0 + 3.0), fbm(d * 4.0 + 8.0), wave) * 2.2;
    float high = fbm(curl) + sin(up * 2.2) * 0.1;
    vec3 color = mix(vec3(0.2, 0.05, 0.3), vec3(0.5, 0.14, 0.46), smoothstep(0.3, 0.42, high));
    color = mix(color, vec3(0.94, 0.42, 0.42), smoothstep(0.41, 0.5, high));
    color = mix(color, vec3(1.0, 0.73, 0.45), smoothstep(0.49, 0.58, high));
    color = mix(color, vec3(1.0, 0.96, 0.86), smoothstep(0.57, 0.7, high));
    color *= 0.86 + 0.28 * fbm(d * vec3(16.0, 26.0, 16.0));`
  const bolts = `
    float spot = smoothstep(0.62, 0.8, fbm(d * 3.2 + 7.0) + 0.06);
    float branch = smoothstep(0.035, 0.0, abs(fbm(d * 7.0 + 2.0) - 0.5));
    result.rgb = vec3(0.75, 0.7, 1.0) * (spot * 0.8 + branch * smoothstep(0.5, 0.62, fbm(d * 3.2 + 7.0)));`
  const ground = new Mesh(ball(), skin('balloons', clouds))
  const lightning = glow('lightning', bolts, 1.006)
  const herd = Array.from({ length: 8 }, (_, i) => floater(i))
  const moons = moonAndItsMoon()
  let time = 0
  return {
    group: new Group().add(ground, halo('#ffb9a0', 0.6, 1.12, true), lightning, ...herd.map(({ at }) => at), moons.group),
    update(dt) {
      time += dt
      ground.rotation.y = time * 0.12
      // Two quick flashes, and then the next one somewhere else.
      const beat = time % 1.7
      if (beat < dt) lightning.rotation.set(Math.random() * 6, Math.random() * 6, 0)
      lightning.material.opacity = beat < 0.07 || (beat > 0.16 && beat < 0.3) ? 1 : 0
      for (const one of herd) one.float(time)
      moons.update(time)
    },
  }
}

/** A big moon with an ocean, and a little lumpy one that goes around it. */
function moonAndItsMoon(): { group: Group; update: (time: number) => void } {
  const ocean = `
    vec3 color = mix(vec3(0.03, 0.2, 0.42), vec3(0.08, 0.4, 0.55), fbm(d * 3.0));
    color = mix(color, vec3(0.96), smoothstep(0.46, 0.62, fbm(d * vec3(3.0, 5.0, 3.0) + 2.0)));
    color = mix(color, vec3(0.92, 0.96, 1.0), smoothstep(0.86, 0.9, abs(d.y) + (fbm(d * 6.0) - 0.5) * 0.15));`
  const moon = new Mesh(ball(), skin('moon', ocean))
  moon.scale.setScalar(0.2)
  const moonmoon = new Mesh(once('moonmoon', () => new SphereGeometry(1, 20, 14)), once('moonmoon-paint', () => new MeshPhysicalMaterial({ color: '#e8c9a0', roughness: 0.9 })))
  moonmoon.scale.set(0.062, 0.05, 0.055)
  const pair = new Group().add(moon, moonmoon)
  const group = new Group().add(pair)
  // Tipped so far that the planet never hides it.
  group.rotation.set(0.75, 0, -0.15)
  return {
    group,
    update(time) {
      pair.position.set(Math.cos(2.4 - time * 0.09) * 1.95, 0, Math.sin(2.4 - time * 0.09) * 1.95)
      moonmoon.position.set(Math.cos(time * 1.1) * 0.36, Math.sin(time * 1.1) * 0.16, Math.sin(time * 1.1) * 0.33)
    },
  }
}

/** Holes from crashes, all over: how deep the ground is here. */
const CRATERS = `
  float craters(vec3 d) {
    float height = 0.0;
    for (int i = 0; i < 46; i++) {
      float n = float(i), y = 1.0 - (n + 0.5) / 23.0, turn = n * 2.4 + hash(vec3(n, 3.0, 1.0)) * 1.4;
      vec3 middle = vec3(cos(turn) * sqrt(1.0 - y * y), y, sin(turn) * sqrt(1.0 - y * y));
      float size = 0.06 + 0.17 * pow(hash(vec3(n, 7.0, 2.0)), 2.2);
      float far = acos(clamp(dot(d, middle), -1.0, 1.0)) / size + (fbm(d * 11.0) - 0.5) * 0.3;
      height += (smoothstep(0.7, 1.0, far) - 1.0) * 0.8 + exp(-pow((far - 1.05) * 5.0, 2.0)) * 0.6;
    }
    return height;
  }`

/** A ball of iron, with rust in its hollows and a glowing tail that points away from the star. */
function magnet(): Painted {
  const iron = `
    float hole = craters(d), rust = smoothstep(0.42, 0.62, fbm(d * 3.5 + fbm(d * 6.0)) - hole * 0.08);
    vec3 color = mix(vec3(0.62, 0.66, 0.74), vec3(0.4, 0.43, 0.52), fbm(d * 8.0));
    color = mix(color, vec3(0.72, 0.31, 0.13), rust * 0.85);
    color *= 0.8 + 0.35 * fbm(d * vec3(4.0, 40.0, 4.0)) + hole * 0.16;`
  const bumps = 'result.rgb = vec3(0.5 + craters(d) * 0.3 + (fbm(d * 30.0) - 0.5) * 0.06);'
  const extra = (): MeshPhysicalMaterialParameters => ({ bumpMap: bakeBall(bumps, { width: 1024, head: CRATERS, data: true }), bumpScale: 6, metalness: 0.35, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 })
  const stream = tail()
  let push = 0
  return {
    group: new Group().add(new Mesh(ball(), skin('iron', iron, CRATERS, extra)), stream),
    update(dt, flare) {
      push = MathUtils.damp(push, flare, 2.5, dt)
      stream.material.uniforms.push.value = push
    },
  }
}

/** How far from the middle of the day side, with a ragged edge. The ocean ends at 1.05. */
const SHORE = 'float shore = acos(clamp(d.x, -1.0, 1.0)) + (fbm(d * 5.0) - 0.5) * 0.35 + (fbm(d * 17.0) - 0.5) * 0.1;'

/** An ocean that always looks at its star, with ice all around it, green lights on the night side, and maybe something alive. */
function eyeball(): Painted {
  const ground = `${SHORE}
    vec3 water = mix(vec3(0.02, 0.12, 0.3), vec3(0.05, 0.42, 0.52), smoothstep(0.45, 1.02, shore));
    float crack = smoothstep(0.03, 0.0, abs(fbm(d * 4.5 + 3.0) - 0.5)) + smoothstep(0.02, 0.0, abs(fbm(d * 9.0) - 0.5)) * 0.6;
    vec3 ice = mix(vec3(0.9, 0.95, 0.98), vec3(0.55, 0.72, 0.86), clamp(crack + smoothstep(0.4, 0.7, fbm(d * 3.0)) * 0.5, 0.0, 1.0));
    float floes = step(0.56, fbm(d * 24.0)) * smoothstep(0.86, 1.05, shore);
    vec3 color = mix(water, ice, max(smoothstep(1.04, 1.07, shore), floes));
    float turn = shore * 4.0;
    vec3 swirled = vec3(d.x, d.y * cos(turn) - d.z * sin(turn), d.y * sin(turn) + d.z * cos(turn));
    float cloud = fbm(swirled * 3.4) + smoothstep(0.5, 0.0, shore) * 0.12;
    color = mix(color, vec3(1.0), smoothstep(0.55, 0.7, cloud) * smoothstep(1.2, 0.7, shore) * 0.85);
    color *= mix(vec3(0.2, 0.26, 0.38), vec3(1.0), smoothstep(-0.55, 0.15, d.x));`
  const lights = `
    float around = atan(d.z, d.x), pole = abs(d.y) + (fbm(vec3(cos(around), sin(around), 1.0) * 2.5) - 0.5) * 0.3;
    float curtain = smoothstep(0.68, 0.78, pole) * smoothstep(0.93, 0.8, pole) * (0.35 + smoothstep(0.35, 0.7, noise(vec3(cos(around), sin(around), 0.0) * 16.0)));
    result.rgb = vec3(0.08, 1.0, 0.42) * curtain * smoothstep(0.25, -0.25, d.x);`
  const alive = `${SHORE}
    float reef = smoothstep(0.6, 0.95, shore) * smoothstep(1.06, 1.0, shore) * smoothstep(0.42, 0.6, fbm(d * 13.0));
    result.rgb = mix(vec3(0.1, 1.0, 0.75), vec3(1.0, 0.25, 0.7), smoothstep(0.42, 0.58, fbm(d * 7.0 + 5.0))) * reef;`
  const [aurora, reef] = [glow('aurora', lights, 1.02), glow('reef', alive, 1.008)]
  const group = new Group().add(new Mesh(ball(), skin('eyeball', ground, '', () => ({ roughness: 0.5 }))), reef, aurora, halo('#9fd0ff', 0.7, 1.14, true))
  let time = 0
  let shine = 0
  return {
    group,
    update(dt, flare) {
      time += dt
      shine = MathUtils.damp(shine, flare, flare > shine ? 6 : 0.9, dt)
      aurora.material.opacity = 0.75 + Math.sin(time * 1.3) * 0.15 + Math.sin(time * 3.1) * 0.08
      reef.material.opacity = shine
    },
  }
}

/** Only light, on top of the ground. */
export function glow(name: string, body: string, size: number): Mesh<SphereGeometry, MeshBasicMaterial> {
  const material = once(`painted-${name}`, () => new MeshBasicMaterial({ map: bakeBall(body, { width: 1024 }), transparent: true, blending: AdditiveBlending, depthWrite: false }))
  const mesh = new Mesh(ball(), material)
  mesh.scale.setScalar(size)
  mesh.renderOrder = 2
  mesh.raycast = () => undefined
  return mesh
}

/** `body` sets `color`, the way he sees it. */
export const skin = (name: string, body: string, head = '', extra = (): MeshPhysicalMaterialParameters => ({ roughness: 0.75 })): MeshPhysicalMaterial =>
  once(`painted-${name}`, () => new MeshPhysicalMaterial({ map: bakeBall(`${body} result.rgb = pow(clamp(color, 0.0, 1.0), vec3(2.2));`, { width: 1024, head }), color: new Color('#ffffff'), ...extra() }))
