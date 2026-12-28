import { AdditiveBlending, Group, Mesh, RingGeometry, ShaderMaterial } from 'three'
import { once } from '../core/once'
import { BRIGHT, Pulsar, pulsarFlow } from '../galaxy/pulsar'
import { grain } from '../world/paint'
import { SLICES } from './lighthouseBoard'
import { EDGES, SLICE, TOP } from './lighthousePlaces'

/** Seconds for one notch. Always slow and soft, however fast he taps: the real star flashes far too quickly to show. */
const TURN = 0.45
/** How far the beam shines past the deck. */
const FAR = 15

/** Shared with the plates of the deck, which light up by themselves. There is only one deck at a time. */
export const beamLight = {
  beams: { value: 1 },
  /** Where the first beam is, and how clearly the next slice shows. */
  turn: { value: 0 },
  next: { value: 0 },
  hint: { value: 0 },
  /** How far the light gets in every slice. */
  reach: { value: new Array<number>(SLICES).fill(FAR) },
  /** Where the deck ends. */
  edge: { value: EDGES[3] },
  flow: pulsarFlow,
  rough: { value: grain() },
}

/** The pulsar, its beams, and the slice where the light goes next. */
export class PulsarBeam {
  readonly group = new Group()
  private readonly star = new Pulsar()
  private from = 0
  private to = 0
  private time = 1

  constructor() {
    this.star.group.position.y = 0.55
    this.star.group.scale.setScalar(0.4)
    const air = new Mesh(
      once('beam-air', () => new RingGeometry(0.3, FAR, 72, 1).rotateX(-Math.PI / 2)),
      once('beam-air-skin', () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: beamLight, vertexShader: VERTEX, fragmentShader: `varying vec2 vAt; ${BEAM_HEAD} ${AIR}` })),
    )
    // Right on the deck, so that its edges are where the lit plates end.
    air.position.y = TOP + 0.05
    air.renderOrder = 4
    air.raycast = () => undefined
    this.group.add(air, this.star.group)
  }

  /** `reach` is how far the light gets in each slice, or nothing if no wall stops it. */
  shape(beams: number, rings: number, reach: (number | undefined)[]): void {
    beamLight.beams.value = beams
    beamLight.edge.value = EDGES[rings]
    beamLight.reach.value = reach.map((far) => far ?? FAR)
  }

  /** Straight there, for a new deck. */
  set(slice: number): void {
    this.from = this.to = slice * SLICE
    this.time = 1
  }

  /** One notch on. */
  turn(): void {
    this.from = this.to
    this.to = this.from + SLICE
    this.time = 0
  }

  get isTurning(): boolean {
    return this.time < 1
  }

  update(dt: number, showsNext: boolean): void {
    this.time = Math.min(1, this.time + dt / TURN)
    const t = this.time * this.time * (3 - 2 * this.time)
    beamLight.turn.value = this.from + (this.to - this.from) * t
    beamLight.next.value = this.to + SLICE
    const hint = showsNext && !this.isTurning ? 1 : 0
    beamLight.hint.value += (hint - beamLight.hint.value) * Math.min(1, dt * 9)
    this.star.spinner.rotation.y = beamLight.turn.value
    this.star.update(dt)
  }
}

const VERTEX = `varying vec2 vAt;
  void main() { vAt = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

/** Where the light is. The plates use this, too. */
export const BEAM_HEAD = `
  uniform sampler2D rough; uniform float flow, beams, turn, next, hint, edge, reach[${SLICES}];
  const float SLICE = ${SLICE.toFixed(6)}, ROUND = 6.2831853;
  /** How far this direction is from the nearest beam, in slices. */
  float off(float way, float beam) {
    float apart = ROUND / beams;
    return abs(mod(way - beam + apart * 0.5, apart) - apart * 0.5) / SLICE;
  }
  /** 1 where no wall is in the way. */
  float open(float way, float far) {
    int slice = int(mod(floor(way / SLICE + 0.5), ${SLICES}.0));
    float stop = 0.0;
    for (int i = 0; i < ${SLICES}; i++) if (i == slice) stop = reach[i];
    return 1.0 - smoothstep(stop - 0.02, stop + 0.02, far);
  }`

/** Lights up a plate, and paints stripes where the light goes next. Gaps stay dark, because nothing is there to light up. */
export const LIT_PLATE = `
  float far = length(vFloor), way = atan(-vFloor.y, vFloor.x);
  float free = open(way, far);
  float on = smoothstep(0.51, 0.48, off(way, turn)) * free;
  float to = off(way, next);
  float stripes = smoothstep(0.35, 0.45, abs(fract(far * 2.2) - 0.5) * 2.0);
  float soon = smoothstep(0.5, 0.48, to) * free * max(smoothstep(0.40, 0.44, to), stripes * 0.5) * hint * (1.0 - on);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.45, 0.3), soon * 0.75);
  totalEmissiveRadiance += vec3(1.0, 0.5, 0.35) * soon * 0.12 + (diffuseColor.rgb * vec3(0.7, 0.95, 1.15) + 0.12) * on * 0.85;`

/** The same light in the air, in streaks that rush outward. It fades out far away. */
const AIR = `
  void main() {
    float far = length(vAt), way = atan(vAt.y, vAt.x);
    float side = off(way, turn);
    if (side > 0.5) discard;
    float apart = ROUND / beams;
    float across = (mod(way - turn + apart * 0.5, apart) - apart * 0.5) / SLICE;
    float streaks = texture2D(rough, vec2(across * 0.9 + 0.5, far * 0.035 - flow * 0.16)).r;
    float core = exp(-side * side * 26.0);
    float on = smoothstep(0.5, 0.2, side) * open(way, far);
    // Thin over the deck, so that he sees what is there, with a clear edge on both sides.
    float thin = smoothstep(edge - 0.1, edge + 0.9, far);
    float fade = mix(0.05 + 0.16 * smoothstep(1.8, 0.4, far), 0.21, thin) * (1.0 - smoothstep(edge, ${FAR}.0, far));
    float rim = smoothstep(0.43, 0.49, side) * open(way, far) * 0.22 * (1.0 - thin);
    vec3 color = mix(vec3(0.35, 0.55, 1.0), vec3(0.75, 0.95, 1.0), core);
    gl_FragColor = vec4(color * (on * fade * (0.55 + streaks * 0.75 + core * 0.35) + rim) * ${BRIGHT}, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
