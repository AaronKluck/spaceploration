import { AdditiveBlending, CylinderGeometry, DoubleSide, Mesh, ShaderMaterial, type BufferGeometry } from 'three'
import { once } from '../core/once'
import { clock, NOISE } from '../world/shading'

/** How long it is, for a planet of radius 1. */
const TAIL = 5.5

/** Glowing dust that streams away from the star. A flare makes it brighter. */
export function tail(): Mesh<BufferGeometry, ShaderMaterial> {
  const shape = once('painted-tail', () => new CylinderGeometry(0.55, 0.98, TAIL, 32, 12, true).rotateZ(Math.PI / 2).translate(-TAIL / 2, 0, 0))
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { clock, push: { value: 0 } },
    vertexShader: `
      varying float vFar; varying vec3 vAt, vNormal2, vEye;
      void main() {
        vFar = -position.x / ${TAIL.toFixed(1)}; vAt = position;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vNormal2 = normalMatrix * normal; vEye = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float clock, push; varying float vFar; varying vec3 vAt, vNormal2, vEye;
      ${NOISE}
      void main() {
        float inside = pow(abs(dot(normalize(vNormal2), normalize(vEye))), 1.6);
        float dust = fbm(vec3(vAt.x * 0.9 + clock * 1.4, vAt.yz * 3.2));
        float thick = inside * smoothstep(0.1, 0.22, vFar) * pow(max(0.0, 1.0 - vFar), 1.5) * smoothstep(0.25, 0.75, dust);
        vec3 color = mix(vec3(1.0, 0.62, 0.2), vec3(0.95, 0.25, 0.4), vFar);
        gl_FragColor = vec4(color * thick * (0.75 + push * 0.9), 1.0);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new Mesh(shape, material)
  mesh.renderOrder = 2
  mesh.raycast = () => undefined
  return mesh
}
