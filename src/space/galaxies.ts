import { AdditiveBlending, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from "three";
import { NOISE } from "./paint";

/** A spiral galaxy that we see from the side: a bright old middle, young blue arms, and dust between them. */
export function createGalaxy(way: Vector3, size: number, lean: [number, number], seed: number, light: number) {
  const sheet = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        ${NOISE}
        uniform float strength;
        varying vec2 at;
        void main() {
          float far = length(at), around = atan(at.y, at.x);
          if (far > 1.0) discard;
          // The arms are logarithmic spirals, like in a real galaxy.
          float wound = around * 2.0 - log(far + 0.03) * 5.4;
          vec3 on = vec3(at * 5.0, ${seed.toFixed(1)});
          float rough = cloud(on), arm = pow(0.5 + 0.5 * cos(wound + 2.2 * (rough - 0.5)), 2.0);
          float dust = pow(0.5 + 0.5 * cos(wound + 1.1 + 2.6 * (rough - 0.5)), 5.0) * smoothstep(0.08, 0.2, far);
          float disc = exp(-far * 4.2) * smoothstep(1.0, 0.6, far);
          float knots = pow(noise(on * 6.0), 6.0) * arm;
          vec3 light = vec3(1.0, 0.78, 0.5) * (2.2 * exp(-far * 21.0) + 0.5 * exp(-far * 7.0));
          light += mix(vec3(0.75, 0.72, 0.7), vec3(0.42, 0.62, 1.0), smoothstep(0.1, 0.5, far)) * disc * (0.16 + 1.5 * arm * (0.35 + rough));
          light += vec3(1.0, 0.32, 0.4) * knots * disc * 5.0;
          light *= 1.0 - 0.72 * dust;
          gl_FragColor = vec4(light * strength, 1.0);
        }
      `,
      uniforms: { strength: { value: light } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    }),
  );
  sheet.position.copy(way).normalize().multiplyScalar(58);
  sheet.scale.setScalar(size);
  sheet.lookAt(0, 0, 0);
  sheet.rotateX(lean[0]);
  sheet.rotateY(lean[1]);
  sheet.material.side = 2;
  sheet.renderOrder = -80;
  return sheet;
}
