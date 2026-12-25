import { LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, WebGLRenderTarget, type IUniform, type RenderTargetOptions, type WebGLRenderer } from "three";

/** Soft chance, that makes clouds. */
export const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float cloud(vec3 p) {
    float sum = 0.0, part = 0.5;
    for (int i = 0; i < 6; i++) { sum += part * noise(p); p = p * 2.03 + 11.7; part *= 0.5; }
    return sum;
  }
`;

type Picture = { width: number; height: number; fragmentShader: string; uniforms?: Record<string, IUniform>; options?: RenderTargetOptions };

/**
 * Paints a picture once on the graphics card, and keeps it. Painting it again for every frame
 * would make phones slow. The shader gets "spot": its place in the picture, from 0 to 1.
 */
export function paintOnce(renderer: WebGLRenderer, picture: Picture) {
  const { target, paintPart } = paintInParts(renderer, picture, 1);
  paintPart();
  return target;
}

/**
 * The same for a picture that takes long: every call of paintPart() paints one strip of it, so that
 * the page never stands still. It returns true when the picture is finished.
 */
export function paintInParts(renderer: WebGLRenderer, { width, height, fragmentShader, uniforms = {}, options }: Picture, parts: number) {
  const target = new WebGLRenderTarget(width, height, { depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter, wrapS: RepeatWrapping, ...options });
  const paint = new ShaderMaterial({
    vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 spot;\n${fragmentShader}`,
    uniforms,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), paint);
  const scene = new Scene();
  scene.add(sheet);
  const camera = new OrthographicCamera();
  let done = 0;
  target.scissorTest = true;
  return {
    target,
    paintPart() {
      if (done === parts) return true;
      target.scissor.set(0, Math.floor((done * height) / parts), width, Math.ceil(height / parts));
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      done++;
      if (done < parts) return false;
      sheet.geometry.dispose();
      paint.dispose();
      return true;
    },
  };
}
