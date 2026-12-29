import { DataTexture, DataUtils, FloatType, HalfFloatType, LinearFilter, Matrix4, Mesh, PlaneGeometry, RGFormat, ShaderMaterial, Vector2, Vector3, WebGLRenderTarget, type PerspectiveCamera } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { calm, renderer } from '../core/engine'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { GAS, GLOW, streaks } from '../galaxy/blackHole'
import { space } from '../world/sky'
import { EDGE, fillView, motionAt, SPOTS, TURN, WAY_OF, wayTable, WAYS } from './bentLight'

/** How many of the dots across are really worked out on a slow device. The rest is filled in between. */
const FEWER = 0.6
/** How many directions are worked out for every picture. */
const LOOKS = 1024

const ways = (): DataTexture =>
  once('close-hole-ways', () => {
    const data = new Uint16Array(WAYS * SPOTS * 2)
    wayTable((at, close, bend) => {
      data[at * 2] = DataUtils.toHalfFloat(close)
      data[at * 2 + 1] = DataUtils.toHalfFloat(bend)
    })
    const table = new DataTexture(data, WAYS, SPOTS, RGFormat, HalfFloatType)
    table.minFilter = table.magFilter = LinearFilter
    table.needsUpdate = true
    return table
  })

/** The black hole from close by, and even from inside. It fills the whole picture, and is in the middle of the scene with radius 1. */
export class CloseHole {
  readonly mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { picture: { value: null } }, vertexShader: FLAT, fragmentShader: COPY }))
  private readonly target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false })
  private readonly quad: FullScreenQuad
  private readonly size = new Vector2()
  private readonly eye = { unproject: { value: new Matrix4() }, turn: { value: new Matrix4() } }
  /** 0 if the camera hovers, and 1 if it falls. */
  fall = 0
  private readonly view = new Float32Array(LOOKS * 2)
  private readonly looks = new DataTexture(this.view, LOOKS, 1, RGFormat, FloatType)
  private readonly from = { value: new Vector3() }
  private readonly place = { value: new Vector3() }
  private readonly time = { value: 40 }
  private readonly bright = { value: 1 }

  /** `lean` is how far the gas leans to one side, in degrees. Without that, it lies flat, and up is y. */
  constructor(lean = 0) {
    const turn = (lean * Math.PI) / 180
    const material = new ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: {
        paths: { value: ways() }, looks: { value: this.looks }, streaks: { value: streaks() }, mist: { value: space() },
        gas: { value: new Vector3(-Math.sin(turn), Math.cos(turn), 0) }, from: this.from, place: this.place, time: this.time, bright: this.bright, ...this.eye,
      },
      vertexShader: `
        uniform mat4 unproject, turn;
        varying vec3 way;
        void main() {
          vec4 eye = unproject * vec4(position.xy, 1.0, 1.0);
          way = (turn * vec4(eye.xyz / eye.w, 0.0)).xyz;
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }`,
      fragmentShader: SHADER,
    })
    this.quad = new FullScreenQuad(material)
    this.mesh.material.uniforms.picture.value = this.target.texture
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = -20
    this.mesh.raycast = () => undefined
  }

  /** 1 is normal, and 0 is all dark. */
  shine(bright: number): void {
    this.bright.value = bright
  }

  /** Call it after the camera has moved. */
  update(dt: number, camera: PerspectiveCamera): void {
    this.time.value += calm.matches ? dt * 0.15 : dt
    const r = camera.position.length()
    const motion = motionAt(r, this.fall)
    this.from.value.copy(camera.position).divideScalar(r)
    this.place.value.set(r, motion.still, motion.speed)
    fillView(this.view, r, motion)
    this.looks.needsUpdate = true
    this.eye.unproject.value.copy(camera.projectionMatrixInverse)
    this.eye.turn.value.copy(camera.matrixWorld)
    this.draw()
  }

  private draw(): void {
    renderer.getDrawingBufferSize(this.size).multiplyScalar(quality.light ? FEWER : 1).round()
    if (this.target.width !== this.size.x || this.target.height !== this.size.y) this.target.setSize(this.size.x, this.size.y)
    renderer.setRenderTarget(this.target)
    this.quad.render(renderer)
    renderer.setRenderTarget(null)
  }

  dispose(): void {
    this.target.dispose()
    this.looks.dispose()
    this.quad.material.dispose()
    this.quad.dispose()
  }
}

const FLAT = `
  varying vec2 at;
  void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }`
const COPY = `
  uniform sampler2D picture;
  varying vec2 at;
  void main() {
    gl_FragColor = vec4(texture2D(picture, at).rgb, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const SHADER = /* glsl */ `
  uniform sampler2D paths, looks, streaks, mist;
  uniform vec3 gas, from, place;
  uniform float time, bright;
  varying vec3 way;
  const float PI = 3.14159265;

  vec2 pathAt(float way, float turn) {
    return texture2D(paths, vec2(way, (turn / ${TURN.toFixed(6)} * ${(SPOTS - 1).toFixed(1)} + 0.5) / ${SPOTS.toFixed(1)})).rg;
  }

  ${GLOW}

  vec2 lookAt(float angle) {
    float at = angle / PI * ${(LOOKS - 1).toFixed(1)};
    int i = int(at);
    return mix(texelFetch(looks, ivec2(i, 0), 0).rg, texelFetch(looks, ivec2(min(i + 1, ${LOOKS - 1}), 0), 0).rg, fract(at));
  }

  vec3 random(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yxz + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }

  vec2 fold(vec2 p) {
    return (1.0 - abs(p.yx)) * vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  }

  /** One star in some of the squares, all of it inside. They are round on the sky, so bent light pulls them into arcs. */
  vec3 starsAt(vec3 to, vec2 sky, float wide, float many, float blur) {
    vec2 square = floor(sky * wide);
    vec3 luck = random(square + wide);
    if (luck.z > many) return vec3(0.0);
    vec2 at = (square + 0.1 + luck.xy * 0.8) / wide * 2.0 - 1.0;
    float high = 1.0 - abs(at.x) - abs(at.y);
    vec2 flat_ = high < 0.0 ? fold(at) : at;
    float size = (0.05 + 0.13 * pow(luck.z / many, 8.0)) / wide;
    float soft = max(size, blur);
    float far = length(to - normalize(vec3(flat_.x, high, flat_.y))) / soft;
    vec3 tint = mix(vec3(1.0, 0.8, 0.55), vec3(0.72, 0.84, 1.0), fract(luck.x * 7.0));
    return tint * exp(-far * far * 2.5) * (size / soft) * smoothstep(0.7, 0.3, soft * wide);
  }

  /** The sky in one direction: folded flat, like a paper ball with eight sides. */
  vec3 skyAt(vec3 to, float push) {
    vec3 n = to / (abs(to.x) + abs(to.y) + abs(to.z));
    vec2 sky = (n.y >= 0.0 ? n.xz : fold(n.xz)) * 0.5 + 0.5;
    float blur = max(length(dFdx(to)), length(dFdy(to))) * 0.6;
    vec3 gases = textureLod(mist, vec2(atan(to.z, to.x) / (2.0 * PI) + 0.5, asin(clamp(to.y, -1.0, 1.0)) / PI + 0.5), 0.0).rgb;
    vec3 stars = starsAt(to, sky, 34.0, 0.55, blur) * 5.0 + starsAt(to, sky, 83.0, 0.6, blur) * 3.0 + starsAt(to, sky, 171.0, 0.6, blur) * 2.0;
    return gases * 0.6 * min(push, 1.5) + stars * pow(push, 1.3);
  }

  void main() {
    vec3 look = normalize(way);
    float r = place.x, still = place.y, speed = place.z;
    float c = dot(look, -from);
    vec3 side = look + c * from;
    float s = length(side);
    side /= max(s, 0.00001);
    float below = still - speed * c;
    float miss = below > 0.0 ? min(r * s / below, 1000.0) : 1000.0;
    float blur = min(fwidth(miss), 0.1);
    // Light that comes from the side of the hole, on its way out.
    bool comesOut = c * still > speed;
    bool misses = miss > ${EDGE.toFixed(5)};
    float edge = smoothstep(-blur, blur, miss - ${EDGE.toFixed(5)});
    float open = below <= 0.0 ? 0.0 : r > 1.5 ? (comesOut ? edge : 1.0) : (comesOut ? 0.0 : 1.0 - edge);
    bool isTrapped = below <= 0.0 || (r <= 1.5 && (comesOut || misses));

    float line = ${WAY_OF};
    float whole = pathAt(line, 0.0).g + PI;
    vec2 here = lookAt(acos(clamp(c, -1.0, 1.0)));
    // Close to its closest point, light in both directions is the same, only from the other end.
    bool isNear = misses && abs(here.g) < 0.8;
    float start = isNear ? whole * 0.5 - here.g : here.r;
    float ahead = isNear || comesOut ? 1.0 : -1.0;
    float turned = ahead > 0.0 ? whole - start : start;

    vec3 color = vec3(0.0);
    float shown = 0.0, hidden = 0.0;
    // Things ahead of somebody who falls are brighter, and things behind are redder.
    float push = clamp(1.0 / max(below, 0.05), 0.0, 4.0);
    if (!isTrapped) {
      float first = atan(dot(gas, from), -dot(side, gas));
      first += first < 0.0 ? PI : 0.0;
      for (int i = 0; i < 3; i++) {
        float turn = first + float(i) * PI;
        float far = 1.0 / max(pathAt(line, clamp(start + ahead * turn, 0.0, ${TURN.toFixed(6)})).r, 0.001);
        vec4 glow = turn < turned ? glowAt(far, turn, miss, side, from, 0.6 * min(push, 1.6)) : vec4(0.0);
        // Deeper gold than from far away, or close up it would all be pale.
        color += glow.rgb * mix(vec3(1.25, 0.78, 0.4), vec3(1.0), smoothstep(1.5, 6.0, glow.r)) * glow.a * (1.0 - hidden);
        shown += glow.a * (1.0 - shown);
        // Gas behind other gas is gone, also where that is thin, or the two would cross.
        if (turn < turned) hidden = max(hidden, max(shown, smoothstep(${GAS.from.toFixed(2)}, ${(GAS.from + 0.3).toFixed(2)}, far) * smoothstep(${GAS.to.toFixed(2)}, ${(GAS.to * 0.86).toFixed(2)}, far)));
      }
    }
    vec3 to = normalize(cos(turned) * from + sin(turned) * side);
    vec3 sky = skyAt(to, push) * mix(vec3(1.0, 0.5, 0.3), vec3(1.0), smoothstep(0.25, 0.9, push));
    color += sky * open * (1.0 - shown);
    gl_FragColor = vec4(min(color, vec3(60.0)) * bright, 1.0);
  }`
