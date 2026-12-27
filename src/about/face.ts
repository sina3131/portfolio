import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector3 } from "three";
import { isSmallScreen } from "@/universe/maps";

/** The part of the photo that is used, in pixels, and how many points its depth has. */
const [WIDE, TALL] = [300, 416];
const [COLUMNS, ROWS] = [76, 105];
/** One pixel of the photo in metres. */
const PIXEL = 0.0008;

/**
 * Alisina's face is a real photo on a surface that follows the real shape of the face. The depth was
 * measured from the same photo. Nothing in the face is made up, so it can only turn as far as the
 * photo shows it. The helmet hides the rest.
 */
export async function createFace(sun: Vector3) {
  const [map, depth] = await Promise.all([
    new TextureLoader().loadAsync(`/about/alisina${isSmallScreen() ? "-small" : ""}.webp`),
    fetch("/about/alisina.bin").then((answer) => {
      if (!answer.ok) throw new Error("No depth today");
      return answer.arrayBuffer();
    }),
  ]);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const heights = new Int16Array(depth);
  const places = new Float32Array(COLUMNS * ROWS * 3);
  const spots = new Float32Array(COLUMNS * ROWS * 2);
  const corners: number[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const i = row * COLUMNS + column;
      const [u, v] = [column / (COLUMNS - 1), row / (ROWS - 1)];
      places.set([(u - 0.5) * WIDE * PIXEL, (0.52 - v) * TALL * PIXEL, (heights[i] / 100) * PIXEL], i * 3);
      spots.set([u, 1 - v], i * 2);
      if (row && column) corners.push(i, i - COLUMNS, i - 1, i - COLUMNS, i - COLUMNS - 1, i - 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("uv", new BufferAttribute(spots, 2));
  geometry.setIndex(corners);
  geometry.computeVertexNormals();

  const uniforms = { map: { value: map }, sun: { value: sun }, time: { value: 0 } };
  const face = new Mesh(
    geometry,
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        uniform float time;
        varying vec2 at;
        varying vec3 facing, toUs;
        void main() {
          at = uv;
          vec4 world = modelMatrix * vec4(position, 1.0);
          facing = normalize(mat3(modelMatrix) * normal);
          toUs = normalize(cameraPosition - world.xyz);
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D map;
        uniform vec3 sun;
        varying vec2 at;
        varying vec3 facing, toUs;
        void main() {
          vec4 photo = texture2D(map, at);
          if (photo.a < 0.03) discard;
          vec3 n = normalize(facing);
          // The photo has its own soft light. The sun of this place only adds a little to it.
          float day = dot(n, sun);
          vec3 light = photo.rgb * (0.62 + 0.5 * smoothstep(-0.5, 0.9, day) * vec3(1.08, 1.0, 0.9));
          float edge = pow(1.0 - max(0.0, dot(n, normalize(toUs))), 2.5);
          light += (photo.rgb + 0.02) * edge * 0.5 * vec3(0.35, 0.6, 1.0);
          gl_FragColor = vec4(light, photo.a);
        }
      `,
      uniforms,
      transparent: true,
    }),
  );
  face.renderOrder = 2;
  return face;
}
