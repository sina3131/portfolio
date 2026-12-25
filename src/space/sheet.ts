import { CustomBlending, type IUniform, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";

const inSpace = /* glsl */ `
  varying vec2 spot;
  varying vec3 way;
  void main() {
    spot = position.xy;
    vec4 world = modelMatrix * vec4(position, 1.0);
    way = world.xyz - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const onScreen = /* glsl */ `
  uniform vec3 place;
  uniform vec2 screen;
  varying vec2 spot;
  void main() {
    spot = position.xy;
    vec2 at = (place.xy + spot * vec2(1.0, -1.0) * place.z) / screen;
    gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
  }
`;

/**
 * A flat sheet that always faces us. Its shader paints something that looks deep, for the price of
 * a few pixels. It gets "spot": the place on the sheet, from -1 to 1. Alpha hides what is behind,
 * and colour without alpha is light on top of it.
 */
export function createSheet(fragmentShader: string, uniforms: Record<string, IUniform>, order: number, vertexShader = inSpace) {
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader: `varying vec2 spot;\n${vertexShader === inSpace ? "varying vec3 way;" : ""}\n${fragmentShader}`,
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), material);
  sheet.renderOrder = order;
  return sheet;
}

/** A sheet that is not in the sky, but at a place on the screen. "place" is x, y and half its width, in pixels. */
export function createScreenSheet(fragmentShader: string, uniforms: Record<string, IUniform>, screen: IUniform<Vector2>, order: number) {
  const place = { value: new Vector3() };
  const sheet = createSheet(fragmentShader, { ...uniforms, place, screen }, order, onScreen);
  sheet.frustumCulled = false;
  return { sheet, place: place.value };
}

/** Turns a flat round sheet into a ball. "seen" points from its middle to us, and "size" is the ball on the sheet. */
export const BALL = /* glsl */ `
  uniform mat3 spin;
  uniform vec3 sun;

  vec3 bulge(vec2 at) { return vec3(at, sqrt(max(0.0, 1.0 - dot(at, at)))); }
  vec2 onMap(vec3 way) { return vec2(atan(way.x, way.z) / 6.2831853 + 0.5, asin(clamp(way.y, -1.0, 1.0)) / 3.1415927 + 0.5); }
  float edgeOf(float far) { float soft = fwidth(far) * 1.2; return 1.0 - smoothstep(1.0 - soft, 1.0, far); }
`;
