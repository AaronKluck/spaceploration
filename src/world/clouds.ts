import { MathUtils, Vector4, type Texture } from 'three'
import { bakeBall, CHART_AT } from './bake'
import type { Storm } from './worlds'

/**
 * The clouds of a planet made of gas. The chart has flat stripes and storms. This stirs them: storms wind up the clouds
 * around them, and winds pull everything else into long, thin swirls.
 */
export const cloudTops = (chart: Texture, storms: Storm[], strength = 1, width?: number): Texture =>
  bakeBall(
    `
    float calm = smoothstep(0.93, 0.8, abs(d.y));
    float still = 1.0;
    vec3 w = windUp(d, still);
    for (int i = 0; i < 12; i++) w = normalize(w + flow(w) * 0.00055 * calm * still);
    vec3 c = chartAt(w, 0.004);
    float threads = fbm(w * vec3(5.0, 46.0, 5.0)) - 0.5;
    float wisps = fbm(w * vec3(26.0, 90.0, 26.0)) - 0.5;
    c *= 1.0 + (mix(0.35, 0.8, calm) * threads + 0.4 * wisps) * ${strength.toFixed(2)};
    c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.1, 1.0, 0.88), smoothstep(0.5, 0.7, fbm(w * vec3(3.0, 24.0, 3.0) + 4.0)) * 0.25 * ${strength.toFixed(2)});
    result = vec4(c, 1.0);`,
    {
      width,
      uniforms: {
        chart: { value: chart },
        storms: { value: storms.map(({ at, size }) => new Vector4(at.x, at.y, at.z, MathUtils.degToRad(size))) },
        wide: { value: storms.map((s) => s.wide) },
      },
      head: `
        uniform sampler2D chart;
        uniform vec4 storms[${storms.length}];
        uniform float wide[${storms.length}];
        ${CHART_AT}
        /** Turns the clouds around each storm, the most in the middle. Inside one, "still" drops to 0 so that it keeps its shape. */
        vec3 windUp(vec3 d, inout float still) {
          for (int i = 0; i < ${storms.length}; i++) {
            vec3 middle = storms[i].xyz;
            if (dot(d, middle) < 0.9) continue;
            vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), middle)), north = cross(middle, east);
            vec2 size = storms[i].w * vec2(wide[i], 1.0);
            vec2 p = vec2(dot(d, east), dot(d, north)) / size;
            float turn = 5.0 * exp(-dot(p, p) * 1.3) * sign(middle.y);
            still = min(still, smoothstep(1.0, 2.4, length(p)));
            p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p * size;
            d = normalize(middle * dot(d, middle) + east * p.x + north * p.y);
          }
          return d;
        }
        float stream(vec3 d) {
          return noise(d * vec3(6.0, 15.0, 6.0)) + noise(d * vec3(17.0, 34.0, 17.0) + 7.0) * 0.45 + noise(d * vec3(44.0, 80.0, 44.0) + 3.0) * 0.14;
        }
        /** Wind that goes around and around, and never piles up anywhere. */
        vec3 flow(vec3 d) {
          vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), d)), north = cross(d, east);
          float e = 0.002;
          float up = stream(d + north * e) - stream(d - north * e);
          float along = stream(d + east * e) - stream(d - east * e);
          return (east * up - north * along) / (2.0 * e);
        }`,
    },
  )
