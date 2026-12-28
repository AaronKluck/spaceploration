import { AdditiveBlending, Group, Mesh, NormalBlending, RingGeometry, ShaderMaterial, type Blending } from 'three'
import { once } from '../core/once'
import { BRIGHT, Pulsar, pulsarFlow } from '../galaxy/pulsar'
import { grain } from '../world/paint'
import { SLICES } from './lighthouseBoard'
import { EDGES, SLICE, TOP } from './lighthousePlaces'

/** Seconds for one notch. Always slow and soft, however fast he taps: the real star flashes far too quickly to show. */
const TURN = 0.45
/** How far the beam shines past the deck. */
const FAR = 15

/** The pulsar, its beams, and the slice where the light goes next. */
export class PulsarBeam {
  readonly group = new Group()
  private readonly uniforms = {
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
  private readonly star = new Pulsar()
  private from = 0
  private to = 0
  private time = 1

  constructor() {
    const floor = this.layer(TOP + 0.03, FLOOR, NormalBlending)
    const air = this.layer(0.5, AIR, AdditiveBlending)
    air.renderOrder = 4
    this.star.group.position.y = 0.55
    this.star.group.scale.setScalar(0.4)
    this.group.add(floor, air, this.star.group)
  }

  private layer(high: number, code: string, blending: Blending): Mesh {
    const shape = once(`beam-ring-${high}`, () => new RingGeometry(0.3, FAR, 72, 1).rotateX(-Math.PI / 2))
    const mesh = new Mesh(shape, new ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: this.uniforms, vertexShader: VERTEX, fragmentShader: `${HEAD} ${code}` }))
    mesh.position.y = high
    mesh.renderOrder = 2
    mesh.raycast = () => undefined
    return mesh
  }

  /** `reach` is how far the light gets in each slice, or nothing if no wall stops it. */
  shape(beams: number, rings: number, reach: (number | undefined)[]): void {
    this.uniforms.beams.value = beams
    this.uniforms.edge.value = EDGES[rings]
    this.uniforms.reach.value = reach.map((far) => far ?? FAR)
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
    this.uniforms.turn.value = this.from + (this.to - this.from) * t
    this.uniforms.next.value = this.to + SLICE
    const hint = showsNext && !this.isTurning ? 1 : 0
    this.uniforms.hint.value += (hint - this.uniforms.hint.value) * Math.min(1, dt * 9)
    this.star.spinner.rotation.y = this.uniforms.turn.value
    this.star.update(dt)
  }
}

const VERTEX = `varying vec2 vAt;
  void main() { vAt = vec2(position.x, -position.z); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const HEAD = `
  uniform sampler2D rough; uniform float flow, beams, turn, next, hint, edge, reach[${SLICES}]; varying vec2 vAt;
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

/** The light on the deck, and stripes where it goes next. */
const FLOOR = `
  void main() {
    float far = length(vAt), way = atan(vAt.y, vAt.x);
    if (far > edge) discard;
    float free = open(way, far);
    float on = smoothstep(0.52, 0.47, off(way, turn)) * free;
    float to = off(way, next);
    float line = smoothstep(0.5, 0.48, to) * free;
    float stripes = smoothstep(0.35, 0.45, abs(fract(far * 2.2) - 0.5) * 2.0);
    float border = smoothstep(0.40, 0.44, to);
    float soon = line * max(border, stripes * 0.42) * hint * (1.0 - on);
    vec3 color = mix(vec3(1.0, 0.45, 0.3), vec3(0.86, 0.95, 1.0), on);
    gl_FragColor = vec4(color, max(on * 0.42, soon * 0.75));
    if (gl_FragColor.a < 0.01) discard;
    gl_FragColor.rgb *= mix(1.0, ${BRIGHT}, on);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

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
    float fade = mix(0.42, 0.3, smoothstep(0.0, edge, far)) * (1.0 - smoothstep(edge, ${FAR}.0, far));
    vec3 color = mix(vec3(0.35, 0.55, 1.0), vec3(0.75, 0.95, 1.0), core);
    gl_FragColor = vec4(color * on * fade * (0.55 + streaks * 0.75 + core * 0.35) * ${BRIGHT}, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
