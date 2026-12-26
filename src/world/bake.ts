import {
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  WebGLRenderTarget,
  type Texture,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { renderer } from '../core/engine'
import { quality } from '../core/quality'
import { NOISE } from './shading'

interface Extra {
  uniforms?: Record<string, { value: unknown }>
  /** Shader functions and uniforms that `body` needs. */
  head?: string
  /** How many dots wide the picture is. */
  width?: number
  /** The numbers are not colors, so leave them exactly as they are. */
  data?: boolean
}

/** For pictures made from a world's small map: the map's color around a spot, softened. */
export const CHART_AT = `
  vec3 near(vec3 d, int i, float reach) {
    float a = float(i) * 2.4;
    return normalize(d + vec3(cos(a), sin(a), cos(a * 1.7)) * sqrt(float(i) / 9.0) * reach);
  }
  vec3 chartAt(vec3 d, float reach) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 9; i++) sum += textureLod(chart, spotOf(near(d, i, reach)), 0.0).rgb;
    return sum / 9.0;
  }`

/** A picture that wraps around a ball. `body` gets `d`, the direction each dot faces, and must set `result`. */
export function bakeBall(body: string, extra: Extra = {}): Texture {
  const { width = quality.light ? 1536 : 3072 } = extra
  const direction = `
    float theta = (1.0 - at.y) * 3.14159265, phi = at.x * 6.2831853;
    vec3 d = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));`
  const texture = bake(width, width / 2, direction + body, extra)
  texture.wrapS = RepeatWrapping
  return texture
}

/** A square picture. `body` gets `at`, from 0 to 1 each way, and must set `result`. */
export const bakeFlat = (body: string, extra: Extra = {}): Texture => bake(2048, 2048, body, extra)

/** Draws a complicated picture once and keeps it, so it costs almost nothing per frame. */
function bake(width: number, height: number, body: string, { uniforms = {}, head = '', data }: Extra): Texture {
  const target = new WebGLRenderTarget(width, height, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    anisotropy: 8,
    colorSpace: data ? NoColorSpace : SRGBColorSpace,
  })
  const material = new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 at;
      ${NOISE}
      vec2 spotOf(vec3 d) { return vec2(atan(d.z, -d.x) / 6.2831853, 1.0 - acos(clamp(d.y, -1.0, 1.0)) / 3.14159265); }
      ${head}
      void main() {
        vec4 result = vec4(1.0);
        ${body}
        gl_FragColor = result;
      }`,
  })
  const quad = new FullScreenQuad(material)
  const before = renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  quad.render(renderer)
  renderer.setRenderTarget(before)
  quad.dispose()
  material.dispose()
  return target.texture
}
