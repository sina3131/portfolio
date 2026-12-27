import { HalfFloatType, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, type Texture, Vector2, type WebGLRenderer, WebGLRenderTarget } from "three";

const vertexShader = "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

/** Makes a picture half as big. Thirteen samples, so that a small bright star does not flicker when it moves. */
const shrink = /* glsl */ `
  uniform sampler2D picture;
  uniform vec2 pixel;
  uniform float isFirst;
  varying vec2 at;
  vec3 look(float x, float y) { return min(texture2D(picture, at + vec2(x, y) * pixel).rgb, vec3(60.0)); }
  // One very bright pixel must not count as much as a whole bright area.
  vec3 calm(vec3 light) { return light / (1.0 + isFirst * 0.12 * max(light.r, max(light.g, light.b))); }
  void main() {
    vec3 middle = look(0.0, 0.0);
    vec3 inner = calm(look(-1.0, 1.0)) + calm(look(1.0, 1.0)) + calm(look(-1.0, -1.0)) + calm(look(1.0, -1.0));
    vec3 cross = calm(look(0.0, 2.0)) + calm(look(0.0, -2.0)) + calm(look(2.0, 0.0)) + calm(look(-2.0, 0.0));
    vec3 corners = calm(look(-2.0, 2.0)) + calm(look(2.0, 2.0)) + calm(look(-2.0, -2.0)) + calm(look(2.0, -2.0));
    gl_FragColor = vec4(calm(middle) * 0.125 + inner * 0.125 + cross * 0.0625 + corners * 0.03125, 1.0);
  }
`;

/** Makes it bigger again, and adds the light of the next bigger one. Together they become a soft glow of every size. */
const grow = /* glsl */ `
  uniform sampler2D picture, bigger;
  uniform vec2 pixel;
  uniform float share;
  varying vec2 at;
  void main() {
    vec3 sum = texture2D(picture, at).rgb * 4.0;
    for (int i = 0; i < 4; i++) {
      vec2 side = vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0);
      sum += texture2D(picture, at + side * pixel).rgb;
      sum += texture2D(picture, at + (i < 2 ? vec2(side.y, 0.0) : vec2(0.0, side.y)) * pixel).rgb * 2.0;
    }
    gl_FragColor = vec4(mix(texture2D(bigger, at).rgb, sum / 16.0, share), 1.0);
  }
`;

/** The last step: glow, exposure, the curve of film, darker corners, and noise that hides steps between dark colours. */
const develop = /* glsl */ `
  uniform sampler2D picture, glow;
  uniform float glowing, exposure, corners, time;
  varying vec2 at;

  // The ACES curve, fitted by Stephen Hill. Very bright colours turn white slowly, like on film.
  vec3 film(vec3 light) {
    const mat3 before = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
    const mat3 after = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    vec3 v = before * light;
    v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
    return clamp(after * v, 0.0, 1.0);
  }
  float chance(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

  void main() {
    vec3 light = mix(texture2D(picture, at).rgb, texture2D(glow, at).rgb, glowing) * exposure;
    vec2 off = at - 0.5;
    light *= 1.0 - corners * smoothstep(0.12, 0.62, dot(off, off) * 1.35);
    vec3 colour = film(light);
    colour = mix(colour * 12.92, 1.055 * pow(max(colour, 0.0031308), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, colour));
    float noise = chance(gl_FragCoord.xy + fract(time) * 61.0) + chance(gl_FragCoord.yx + 17.0 + fract(time) * 43.0) - 1.0;
    gl_FragColor = vec4(colour + noise / 210.0, 1.0);
  }
`;

const LEVELS = 6;

export type Film = ReturnType<typeof createFilm>;

/**
 * Everything on this site is filmed with the same camera. The 3D draws real amounts of light, where
 * the sun is a thousand times brighter than a cloud, and the film turns it into what a screen can show.
 */
export function createFilm(renderer: WebGLRenderer, { samples = 4, exposure = 1, glowing = 0.09, corners = 0.35 } = {}) {
  const options = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter };
  const picture = new WebGLRenderTarget(4, 4, { ...options, samples });
  const [small, big] = [0, 1].map(() => Array.from({ length: LEVELS }, () => new WebGLRenderTarget(4, 4, { ...options, depthBuffer: false })));
  const make = (fragmentShader: string, uniforms: Record<string, { value: unknown }>) =>
    new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const shrinking = make(shrink, { picture: { value: null }, pixel: { value: new Vector2() }, isFirst: { value: 0 } });
  const growing = make(grow, { picture: { value: null }, bigger: { value: null }, pixel: { value: new Vector2() }, share: { value: 0.62 } });
  const developing = make(develop, { picture: { value: null }, glow: { value: null }, glowing: { value: glowing }, exposure: { value: exposure }, corners: { value: corners }, time: { value: 0 } });

  const sheet = new Mesh(new PlaneGeometry(2, 2), shrinking);
  sheet.frustumCulled = false;
  const scene = new Scene();
  scene.add(sheet);
  const camera = new OrthographicCamera();
  const size = new Vector2();

  function run(material: ShaderMaterial, from: Texture, to: WebGLRenderTarget | null) {
    sheet.material = material;
    material.uniforms.picture.value = from;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
  }

  return {
    /** Change "exposure" to look at something very bright or very dark. */
    settings: developing.uniforms as Record<"exposure" | "glowing" | "corners" | "time", { value: number }>,
    /** From now on, everything is drawn on the film. */
    start() {
      renderer.getDrawingBufferSize(size);
      if (picture.width !== size.x || picture.height !== size.y) {
        picture.setSize(size.x, size.y);
        for (let i = 0; i < LEVELS; i++) for (const one of [small[i], big[i]]) one.setSize(Math.max(2, size.x >> (i + 1)), Math.max(2, size.y >> (i + 1)));
      }
      renderer.setRenderTarget(picture);
    },
    /** Develops the film and shows it. */
    show(time = 0) {
      const wasClearing = renderer.autoClear;
      renderer.autoClear = false;
      let from = picture;
      for (let i = 0; i < LEVELS; i++) {
        shrinking.uniforms.pixel.value.set(1 / from.width, 1 / from.height);
        shrinking.uniforms.isFirst.value = i ? 0 : 1;
        run(shrinking, from.texture, small[i]);
        from = small[i];
      }
      for (let i = LEVELS - 2; i >= 0; i--) {
        growing.uniforms.pixel.value.set(1 / from.width, 1 / from.height);
        growing.uniforms.bigger.value = small[i].texture;
        run(growing, from.texture, big[i]);
        from = big[i];
      }
      developing.uniforms.glow.value = from.texture;
      developing.uniforms.time.value = time;
      run(developing, picture.texture, null);
      renderer.autoClear = wasClearing;
    },
    dispose() {
      for (const one of [picture, ...small, ...big, shrinking, growing, developing, sheet.geometry]) one.dispose();
    },
  };
}
