import { DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
import { quality } from '../core/quality'
import { clock, edit, NOISE } from '../world/shading'

/** How wide and how high the rain reaches. */
const WIDE = 26
const HIGH = 26

/** Deep down in an icy giant: thick, slow slush, dark at the bottom, with diamonds raining through it. */
export function deepInside(): Group {
  return new Group().add(slush(), rain(quality.light ? 60 : 150))
}

function slush(): Mesh {
  const material = new ShaderMaterial({
    depthWrite: false,
    side: DoubleSide,
    uniforms: { time: clock },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform float time;
      ${NOISE.replace('i < 6', 'i < 4')}
      void main() {
        vec3 q = vec3(at * 0.09, time * 0.02);
        q.xy += (vec2(fbm(q * 2.0), fbm(q * 2.0 + 5.0)) - 0.5) * 1.3;
        float n = fbm(q * vec3(1.6, 3.4, 1.0));
        float high = smoothstep(-15.0, 15.0, at.y);
        vec3 c = mix(vec3(0.010, 0.045, 0.110), vec3(0.055, 0.330, 0.400), high);
        c = mix(c, c * 2.1 + vec3(0.0, 0.03, 0.04), smoothstep(0.42, 0.75, n));
        c += vec3(0.25, 0.09, 0.02) * smoothstep(-6.0, -17.0, at.y) * (0.4 + n);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(90, 70), material)
  mesh.position.z = -9
  mesh.renderOrder = -5
  return mesh
}

/** Small diamonds that fall and tumble behind the wheel, moved by the graphics card. */
function rain(count: number): InstancedMesh {
  const shape = new LatheGeometry([[0.0001, -0.4], [0.4, 0.1], [0.24, 0.31], [0.0001, 0.31]].map(([x, y]) => new Vector2(x, y)), 6).toNonIndexed()
  shape.computeVertexNormals()
  shape.setAttribute('luck', new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4))
  const material = edit(new MeshPhysicalMaterial({ color: '#bdeeff', emissive: '#2c8fc0', emissiveIntensity: 0.6, roughness: 0.1, flatShading: true }), 'diamond-rain', {
    uniforms: { time: clock },
    vertex: [
      'attribute vec4 luck; uniform float time;',
      `float turn = time * (0.6 + luck.w) + luck.x * 6.28;
      transformed.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * transformed.xz;
      transformed *= 0.12 + 0.2 * luck.w * luck.w;
      float fall = fract(luck.y - time * (0.025 + 0.035 * luck.w));
      transformed += vec3((luck.x - 0.5) * ${WIDE}.0, (fall - 0.5) * ${HIGH}.0, -2.2 - luck.z * 5.0);`,
    ],
  })
  const mesh = new InstancedMesh(shape, material, count)
  const same = new Matrix4()
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, same)
  mesh.frustumCulled = false
  return mesh
}
