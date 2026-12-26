import { DoubleSide, Mesh, RingGeometry, ShaderMaterial, type MeshPhysicalMaterial } from 'three'
import { once } from '../../core/once'
import { SUN } from '../paint'
import { edit, NOISE } from '../shading'

/**
 * Where the real rings begin and end, in Saturn widths from its middle: https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html
 * From the inside out: thin gray ones, the wide bright ones, the big gap named after Cassini, and the last bright ones.
 */
export const RINGS = { from: 1.12, thin: 1.24, bright: 1.526, gap: 1.95, last: 2.027, to: 2.27 }

const sun = { value: SUN.clone().normalize() }
/** The Sun's direction as the turning world sees it. */
const SUN_HERE = 'normalize(transpose(mat3(modelMatrix)) * sun)'

/** How much light the rings stop, this far from the middle of Saturn. */
const THICK = `
  float ringThick(float r) {
    float fine = noise(vec3(r * 60.0, 1.0, 2.0)) * 0.6 + noise(vec3(r * 190.0, 5.0, 2.0)) * 0.4;
    float a = 0.1 * smoothstep(${RINGS.from}, 1.15, r);
    a = mix(a, 0.2 + 0.3 * fine, smoothstep(1.235, 1.245, r));
    a = mix(a, 0.82 + 0.2 * fine, smoothstep(1.52, 1.54, r));
    a = mix(a, 0.05 + 0.1 * fine, smoothstep(1.944, 1.952, r));
    a = mix(a, 0.68 + 0.2 * fine, smoothstep(2.018, 2.028, r));
    a *= 1.0 - 0.9 * smoothstep(0.012, 0.007, abs(r - 2.214));
    return a * smoothstep(${RINGS.to}, 2.264, r);
  }`

/** Real rings are flatter than paper for their size, so they are only a flat disc here. Saturn's shadow falls on them. */
export const rings = (): Mesh => {
  const mesh = new Mesh(
    once('saturn-rings', () => new RingGeometry(RINGS.from, RINGS.to, 200, 1).rotateX(-Math.PI / 2)),
    once('saturn-rings-paint', ringPaint),
  )
  mesh.name = 'rings'
  mesh.renderOrder = 1
  return mesh
}

const ringPaint = (): ShaderMaterial =>
  new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    uniforms: { sun },
    vertexShader: `uniform vec3 sun; varying vec3 vAt, vSun;
      void main() { vAt = position; vSun = ${SUN_HERE}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vAt, vSun;
      ${NOISE}
      ${THICK}
      void main() {
        float r = length(vAt.xz);
        float a = ringThick(r);
        float stripes = noise(vec3(r * 34.0, 4.0, 9.0)) * 0.55 + noise(vec3(r * 120.0, 2.0, 3.0)) * 0.45;
        vec3 c = mix(vec3(0.4, 0.31, 0.22), vec3(1.0, 0.88, 0.68), stripes * 0.75 + 0.32 * smoothstep(1.45, 1.75, r));
        c = mix(c, c * vec3(0.86, 0.9, 0.98), smoothstep(1.95, 2.0, r));
        // Behind Saturn, seen from the Sun, it is dark.
        vec3 squash = vec3(1.0, 1.11, 1.0), s = normalize(vSun * squash);
        float ahead = dot(vAt, s);
        float miss = length(vAt - s * ahead);
        float lit = ahead > 0.0 ? 1.0 : smoothstep(0.985, 1.015, miss);
        gl_FragColor = vec4(c * mix(0.045, 1.0, lit) * (0.72 + 0.4 * abs(vSun.y)), a);
        if (a < 0.01) discard;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })

/** The rings throw a striped shadow on the clouds. */
export const ringShadow = (clouds: MeshPhysicalMaterial): MeshPhysicalMaterial =>
  edit(clouds, 'ringed', {
    uniforms: { sun },
    vertex: ['uniform vec3 sun; varying vec3 vBallAt, vSunHere;', `vBallAt = position; vSunHere = ${SUN_HERE};`],
    head: `varying vec3 vBallAt, vSunHere; ${NOISE} ${THICK}`,
    color: `
      float toRing = -vBallAt.y / vSunHere.y;
      if (toRing > 0.0) {
        float r = length((vBallAt + vSunHere * toRing).xz);
        if (r > ${RINGS.from} && r < ${RINGS.to}) diffuseColor.rgb *= 1.0 - 0.72 * ringThick(r);
      }`,
  })
