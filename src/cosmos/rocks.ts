import { Color, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, type IUniform, Mesh, ShaderMaterial } from "three";
import { STAGE } from "@/playground/stage";

const COUNT = 150;

const shader = {
  vertexShader: /* glsl */ `
    ${STAGE}
    // Its way around: how far out, where it starts, how high, and how big it is.
    attribute vec4 orbit;
    attribute vec4 spin;
    uniform float time;
    varying vec3 facing;
    varying float fade, seen;

    vec3 turnAround(vec3 p, vec3 axis, float angle) {
      return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1.0 - cos(angle));
    }

    void main() {
      vec3 axis = normalize(spin.xyz - 0.5);
      float angle = time * (0.15 + 0.5 * spin.w) + spin.w * 40.0;
      // Every rock is longer in its own direction.
      vec3 stretched = (0.65 + 0.7 * spin.xyz);
      vec3 rock = turnAround(position * stretched, axis, angle) * orbit.w;
      float around = orbit.y + time * 0.06 / pow(orbit.x, 1.5);
      vec3 middle = vec3(cos(around) * orbit.x, sin(around) * orbit.x, orbit.z);
      // The belt leans, so it passes in front of the landscape on one side.
      middle.z += 0.2 * sin(around + 0.6);
      float zoom;
      gl_Position = onStage(middle + rock, zoom);
      // No rocks behind the text next to the landscape, or below it.
      vec2 at = (gl_Position.xy * vec2(0.5, -0.5) + 0.5) * screen - box.xy;
      seen = smoothstep(-30.0, 60.0, at.x) * (1.0 - smoothstep(box.w - 50.0, box.w, at.y));
      facing = toUs(turnAround(normalize(normal / stretched), axis, angle));
      fade = smoothstep(5.6, 3.6, 3.6 - toUs(middle).z);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 stone, light, ground;
    uniform float strength;
    varying vec3 facing;
    varying float fade, seen;
    void main() {
      vec3 way = normalize(facing);
      float day = max(0.0, dot(way, normalize(vec3(-0.62, 0.62, 0.42))));
      float rim = pow(1.0 - max(0.0, way.z), 3.0);
      vec3 colour = ground + stone * (0.1 + 0.75 * day) + light * (0.35 * day * day + 0.14 * rim);
      gl_FragColor = vec4(mix(ground, colour, 0.35 + 0.65 * fade), strength * seen);
    }
  `,
};

/** A ball with dents. Its flat sides catch the light like stone. */
function createRock() {
  const ball = new IcosahedronGeometry(1, 2);
  const place = ball.getAttribute("position");
  for (let i = 0; i < place.count; i++) {
    const [x, y, z] = [place.getX(i), place.getY(i), place.getZ(i)];
    const dent = 1 + 0.17 * Math.sin(x * 4.1 + y * 2.3) + 0.13 * Math.sin(y * 5.3 - z * 3.1 + 1) + 0.09 * Math.sin(z * 8.7 + x * 6.1);
    place.setXYZ(i, x * dent, y * dent, z * dent);
  }
  ball.computeVertexNormals();
  return ball;
}

/** A belt of rocks that goes around the landscape. */
export function createRocks(stage: Record<"box" | "screen" | "turn", IUniform>, ground: string) {
  const geometry = new InstancedBufferGeometry();
  const rock = createRock();
  geometry.setAttribute("position", rock.getAttribute("position"));
  geometry.setAttribute("normal", rock.getAttribute("normal"));
  const orbits = Array.from({ length: COUNT }, () => [
    1.62 + 0.42 * Math.random(),
    Math.random() * Math.PI * 2,
    (Math.random() - 0.5) * 0.12,
    0.0045 + 0.034 * Math.random() ** 5,
  ]);
  geometry.setAttribute("orbit", new InstancedBufferAttribute(Float32Array.from(orbits.flat()), 4));
  geometry.setAttribute("spin", new InstancedBufferAttribute(Float32Array.from({ length: COUNT * 4 }, Math.random), 4));
  geometry.instanceCount = COUNT;

  const own = (hex: string) => ({ value: new Color(hex).convertLinearToSRGB() });
  const uniforms = { ...stage, time: { value: 0 }, strength: { value: 1 }, stone: own("#8a8f86"), light: own("#ffe9c9"), ground: own(ground) };
  const mesh = new Mesh(geometry, new ShaderMaterial({ ...shader, uniforms, transparent: true }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}
