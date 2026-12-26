import { AdditiveBlending, Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, RingGeometry, SphereGeometry, type MeshPhysicalMaterialParameters } from 'three'
import type { PaintedLook } from '../content/stops'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'

/** A planet of radius 1, the way it could look. Its +x side always faces its star. */
export interface Painted {
  group: Group
  /** `flare` goes from 0 to 1, and is how much of the star's flare reaches it. */
  update(dt: number, flare: number): void
}

/** Each is made the first time he imagines it. The ideas behind them are in the stop's own file. */
const MAKERS: Record<PaintedLook, () => Painted> = { ringed, lava, eyeball }

export const paintedPlanet = (look: PaintedLook): Painted => MAKERS[look]()

const ball = () => once('painted-ball', () => new SphereGeometry(1, 64, 40))
const RING = { from: 1.35, to: 1.85 }

/** A cool giant with white water clouds, narrow rings, and a moon with an ocean. */
function ringed(): Painted {
  const clouds = `
    float up = d.y * 5.0 + (fbm(d * vec3(2.0, 5.0, 2.0)) - 0.5) * 1.1;
    float band = 0.5 + 0.5 * sin(up * 3.1);
    vec3 color = mix(vec3(0.56, 0.68, 0.79), vec3(0.93, 0.91, 0.85), smoothstep(0.2, 0.75, band));
    color = mix(color, vec3(0.78, 0.66, 0.54), smoothstep(0.62, 0.95, 0.5 + 0.5 * sin(up * 1.7 + 1.0)) * 0.55);
    color = mix(color, vec3(1.0), smoothstep(0.52, 0.72, fbm(d * vec3(5.0, 16.0, 5.0) + 4.0)) * 0.6);`
  const ocean = `
    vec3 color = mix(vec3(0.03, 0.2, 0.42), vec3(0.08, 0.4, 0.55), fbm(d * 3.0));
    color = mix(color, vec3(0.96), smoothstep(0.46, 0.62, fbm(d * vec3(3.0, 5.0, 3.0) + 2.0)));
    color = mix(color, vec3(0.92, 0.96, 1.0), smoothstep(0.86, 0.9, abs(d.y) + (fbm(d * 6.0) - 0.5) * 0.15));`
  const moon = new Mesh(ball(), skin('moon', ocean))
  moon.scale.setScalar(0.19)
  const all = new Group().add(new Mesh(ball(), skin('ringed', clouds)), halo('#a9c8e8', 0.5, 1.12, true), hoop(), moon)
  all.rotation.set(0.38, 0, -0.2)
  let angle = 2.2
  return {
    group: new Group().add(all),
    update(dt) {
      angle -= dt * 0.09
      moon.position.set(Math.cos(angle) * 2.15, 0, Math.sin(angle) * 2.15)
      moon.rotation.y += dt * 0.1
    },
  }
}

/** Two thin bands of dust and ice. */
function hoop(): Mesh {
  const paint = once('painted-hoop', () => {
    const material = new MeshBasicMaterial({ color: '#d9c9ae', transparent: true, side: DoubleSide, depthWrite: false })
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float far;\nvoid main() {\nfar = length(position.xz);')
      shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying float far;\nvoid main() {').replace(
        '#include <color_fragment>',
        `float fine = 0.65 + 0.2 * sin(far * 95.0) + 0.15 * sin(far * 233.0);
        float gap = smoothstep(0.0, 0.012, abs(far - 1.66) - 0.022);
        diffuseColor.a = 0.8 * fine * gap * smoothstep(${RING.from}, 1.42, far) * smoothstep(${RING.to}, 1.82, far);`,
      )
    }
    return material
  })
  const mesh = new Mesh(once('painted-hoop-shape', () => new RingGeometry(RING.from, RING.to, 128, 1).rotateX(-Math.PI / 2)), paint)
  mesh.renderOrder = 1
  mesh.raycast = () => undefined
  return mesh
}

/** Holes from crashes, all over: how deep the ground is here, and how much ice lies at the bottom. */
const CRATERS = `
  vec2 craters(vec3 d) {
    float height = 0.0, ice = 0.0;
    for (int i = 0; i < 46; i++) {
      float n = float(i), y = 1.0 - (n + 0.5) / 23.0, turn = n * 2.4 + hash(vec3(n, 3.0, 1.0)) * 1.4;
      vec3 middle = vec3(cos(turn) * sqrt(1.0 - y * y), y, sin(turn) * sqrt(1.0 - y * y));
      float size = 0.06 + 0.17 * pow(hash(vec3(n, 7.0, 2.0)), 2.2);
      if (abs(y) > 0.8) size = max(size, 0.12);
      float far = acos(clamp(dot(d, middle), -1.0, 1.0)) / size + (fbm(d * 11.0) - 0.5) * 0.3;
      height += (smoothstep(0.7, 1.0, far) - 1.0) * 0.8 + exp(-pow((far - 1.05) * 5.0, 2.0)) * 0.6;
      if (abs(y) > 0.8) ice = max(ice, 1.0 - smoothstep(0.5, 0.72, far + (fbm(d * 30.0) - 0.5) * 0.5));
    }
    return vec2(height, ice);
  }`

/** Bare black stone, in old streams of lava. There is ice in the darkest holes near its poles. */
function lava(): Painted {
  const stone = `
    vec2 hole = craters(d);
    float stream = fbm(d * vec3(3.0, 3.0, 3.0) + fbm(d * 5.0) * 1.6);
    vec3 color = mix(vec3(0.2, 0.19, 0.21), vec3(0.55, 0.43, 0.37), smoothstep(0.34, 0.64, stream));
    color *= 0.75 + 0.5 * fbm(d * 26.0) + hole.x * 0.22;
    color = mix(color, vec3(0.86, 0.95, 1.0), hole.y);`
  const bumps = `
    float stream = fbm(d * 3.0 + fbm(d * 5.0) * 1.6);
    result.rgb = vec3(0.5 + craters(d).x * 0.3 + stream * 0.25 + (fbm(d * 30.0) - 0.5) * 0.12);`
  const material = skin('lava', stone, CRATERS, () => ({ bumpMap: bakeBall(bumps, { width: 1024, head: CRATERS, data: true }), bumpScale: 6, roughness: 0.85 }))
  const group = new Group().add(new Mesh(ball(), material))
  // Its pole leans toward us, so that he can see the ice.
  group.rotation.x = -0.45
  return { group: new Group().add(group), update: () => undefined }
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
function glow(name: string, body: string, size: number): Mesh<SphereGeometry, MeshBasicMaterial> {
  const material = once(`painted-${name}`, () => new MeshBasicMaterial({ map: bakeBall(body, { width: 1024 }), transparent: true, blending: AdditiveBlending, depthWrite: false }))
  const mesh = new Mesh(ball(), material)
  mesh.scale.setScalar(size)
  mesh.renderOrder = 2
  mesh.raycast = () => undefined
  return mesh
}

/** `body` sets `color`, the way he sees it. */
const skin = (name: string, body: string, head = '', extra = (): MeshPhysicalMaterialParameters => ({ roughness: 0.75 })): MeshPhysicalMaterial =>
  once(`painted-${name}`, () => new MeshPhysicalMaterial({ map: bakeBall(`${body} result.rgb = pow(clamp(color, 0.0, 1.0), vec3(2.2));`, { width: 1024, head }), color: new Color('#ffffff'), ...extra() }))
