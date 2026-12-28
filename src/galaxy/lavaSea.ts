import { Color, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, Vector4, type Texture } from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { bakeFlat } from '../world/bake'
import { clock, edit } from '../world/shading'

const WRAPPED = `
  float wrapped(vec2 p, float n, float z) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(vec3(mod(i, n), z)), hash(vec3(mod(i + vec2(1, 0), n), z)), f.x), mix(hash(vec3(mod(i + vec2(0, 1), n), z)), hash(vec3(mod(i + vec2(1, 1), n), z)), f.x), f.y);
  }
  float rough(vec2 at, float n, float z) {
    float sum = 0.0, much = 0.5;
    for (int i = 0; i < 4; i++) { sum += much * wrapped(at * n, n, z + float(i)); n *= 2.0; much *= 0.5; }
    return sum;
  }
  // How far the nearest crack is, a number for this plate, and where in the plate we are.
  vec4 plates(vec2 p, float n, float z) {
    vec2 cell = floor(p), home = vec2(0.0);
    float near = 9.0, name = 0.0, edge = 9.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
      vec2 c = cell + vec2(i, j);
      vec3 k = vec3(mod(c, n), z);
      vec2 to = c + 0.12 + 0.76 * vec2(hash(k), hash(k + 11.0)) - p;
      if (dot(to, to) < near) { near = dot(to, to); home = to; name = hash(k + 23.0); }
    }
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
      vec2 c = cell + vec2(i, j);
      vec3 k = vec3(mod(c, n), z);
      vec2 to = c + 0.12 + 0.76 * vec2(hash(k), hash(k + 11.0)) - p;
      if (dot(to - home, to - home) > 0.0001) edge = min(edge, dot(0.5 * (to + home), normalize(to - home)));
    }
    return vec4(edge, name, home);
  }`

/**
 * Plates of cooled skin. It repeats without a seam. Red is how far a crack is, green is how high the skin is,
 * blue is slow noise, stretched so that its steps don't show, and the last number is fine noise.
 */
const skin = (): Texture =>
  once('lava-skin', () =>
    bakeFlat(
      `
      vec2 bent = vec2(rough(at, 4.0, 1.0), rough(at, 4.0, 31.0)) - 0.5;
      vec2 torn = vec2(rough(at, 24.0, 61.0), rough(at, 24.0, 91.0)) - 0.5;
      vec4 big = plates(at * 7.0 + bent * 1.5 + torn * 0.2, 7.0, 2.0);
      vec4 small = plates(at * 21.0 + bent * 3.0 + torn * 0.3, 21.0, 5.0);
      // Some of the big plates are cracked themselves, but not as deeply.
      float edge = min(big.x, small.x * 0.4 + 0.07 + step(0.45, big.y));
      // Skin that got pushed together lies in folds, like a rug.
      float turn = big.y * 6.2832;
      float along = dot(big.zw, vec2(cos(turn), sin(turn))), across = dot(big.zw, vec2(-sin(turn), cos(turn)));
      float folds = abs(sin(along * 15.0 + across * across * 9.0 + rough(at, 14.0, 121.0) * 5.0));
      float height = smoothstep(0.0, 0.22, edge) * 0.45 + folds * 0.3 * smoothstep(0.35, 0.6, rough(at, 6.0, 151.0)) + rough(at, 48.0, 181.0) * 0.25;
      result = vec4(sqrt(clamp(edge, 0.0, 1.0)), height, rough(at, 5.0, 211.0) * 1.8 - 0.36, rough(at, 16.0, 241.0));`,
      { data: true, head: WRAPPED },
    ),
  )

export interface SeaLook {
  /** The color of lava, from the hottest to the coolest. */
  white: string
  hot: string
  warm: string
  dull: string
  /** Cold skin, and the light that shines on it. */
  crust: string
  shine: string
}

const LOOK: SeaLook = { white: '#fff3b0', hot: '#ffb21c', warm: '#ff4a06', dull: '#8f0c12', crust: '#2b1430', shine: '#a58bc4' }
/** With full detail, everything goes through the lens in engine.ts, which makes bright yellow pale. So the lava starts out more orange there. */
const THROUGH_LENS: Partial<SeaLook> = quality.light ? {} : { white: '#ffc93c', hot: '#ff8a00', warm: '#ff3c00', shine: '#8f74b0' }
/** Seconds that a splash glows. */
const SPLASH = 2.4

/** A sea of melted rock. It cools at the top, and the skin tears, sinks and melts again. */
export class LavaSea {
  readonly mesh: Mesh
  /** From 0, all melted, to 1, all frozen over. */
  readonly frozen = { value: 0.6 }
  /** Where the last splash was, and how old it is. */
  private readonly splashed = { value: new Vector4(0, 0, SPLASH, 0) }

  constructor(look: Partial<SeaLook> = {}, width = 160) {
    const colors = Object.fromEntries(Object.entries({ ...LOOK, ...THROUGH_LENS, ...look }).map(([name, color]) => [name, { value: new Color(color) }]))
    const material = edit(new MeshBasicMaterial({ toneMapped: false }), 'lava-sea', {
      uniforms: { skin: { value: skin() }, clock, frozen: this.frozen, splashed: this.splashed, ...colors },
      vertex: ['varying vec3 vPlace;', 'vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;'],
      // Baked pictures don't repeat by themselves.
      head: `varying vec3 vPlace; uniform sampler2D skin; uniform float clock, frozen; uniform vec4 splashed; uniform vec3 white, hot, warm, dull, crust, shine;
        vec4 skinAt(vec2 p) { vec4 it = textureGrad(skin, fract(p), dFdx(p), dFdy(p)); it.b = it.b / 1.8 + 0.2; return it; }
        // The color of rock that is this hot, from 0 to 1.
        vec3 glowOf(float heat) {
          vec3 low = mix(dull * smoothstep(0.0, 0.3, heat), warm, smoothstep(0.25, 0.55, heat));
          return mix(mix(low, hot, smoothstep(0.5, 0.78, heat)), white, smoothstep(0.78, 1.0, heat));
        }`,
      color: `
        vec2 p = vPlace.xz * 0.06;
        vec4 slow = skinAt(p * 0.53 + clock * vec2(0.0011, -0.0007));
        vec2 q = p + (slow.b - 0.5) * vec2(0.08, -0.05) + clock * vec2(0.0016, 0.0009);
        vec4 here = skinAt(q);
        float edge = here.r * here.r;
        // A ring runs out from a splash and opens the cracks on its way.
        float far = distance(vPlace.xz, splashed.xy), old = splashed.z / ${SPLASH.toFixed(1)};
        float ring = smoothstep(0.5, 0.0, abs(far - old * 2.6)) * (1.0 - old) + smoothstep(1.1, 0.2, far) * (1.0 - old) * 0.8;
        // Cracks open and close, and here and there the skin has just sunk.
        float tide = sin(clock * 0.16 + slow.b * 19.0) * 0.5 + 0.5;
        float open = 0.012 + 0.05 * tide + smoothstep(frozen, frozen + 0.2, slow.b + tide * 0.12) * 0.4 + ring * 0.16;
        float melted = 1.0 - smoothstep(open * 0.9 - 0.01, open * 1.1 + 0.01, edge);
        // Melted rock runs in streaks, and it is hottest where it wells up.
        float run = skinAt(q * 1.7 + (here.b - 0.5) * vec2(0.2, -0.13) + clock * vec2(-0.004, 0.006)).b;
        float heat = 0.6 + (run - 0.47) * 1.3 + (0.5 - edge / max(open, 0.05)) * 0.16 + ring * 0.25;
        // The skin next to a crack is still glowing.
        float ember = exp(-max(edge - open, 0.0) / (0.035 + 0.05 * tide)) * 0.5 + ring * 0.25;
        vec2 side = vec2(0.0011, 0.0);
        vec2 slope = vec2(here.g - skinAt(q + side.xy).g, here.g - skinAt(q + side.yx).g);
        vec3 up = normalize(vec3(slope.x * 7.0, 1.0, slope.y * 7.0));
        vec3 look = normalize(cameraPosition - vPlace);
        float lit = max(dot(up, normalize(vec3(-0.6, 0.62, 0.45))), 0.0);
        float gleam = pow(max(dot(up, normalize(look + vec3(-0.6, 0.62, 0.45))), 0.0), 26.0);
        vec3 cold = crust * (0.5 + 2.6 * lit * lit) * (0.7 + here.a * 0.7) + shine * gleam * 0.5;
        diffuseColor.rgb = mix(cold + glowOf(ember * (0.75 + here.g * 0.5)), glowOf(clamp(heat, 0.45, 1.0)), melted);`,
    })
    this.mesh = new Mesh(new PlaneGeometry(width, width).rotateX(-Math.PI / 2), material)
  }

  /** Something fell in, and the lava opens around it. */
  splash({ x, z }: Vector3): void {
    this.splashed.value.set(x, z, 0, 0)
  }

  update(dt: number): void {
    this.splashed.value.z = Math.min(SPLASH, this.splashed.value.z + dt)
  }
}
