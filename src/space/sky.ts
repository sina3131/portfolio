import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  type PerspectiveCamera,
  PlaneGeometry,
  Points,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

/** One star: where it is, how many pixels wide, its colour, and if it has a cross of light. */
type Star = { place: Vector3; size: number; tint: Color; hasCross?: boolean };

/** Real stars are not all white. Hot ones are blue, cool ones are golden. Green keeps them in our world. */
const TINTS = ["#ffffff", "#ffffff", "#d9ffe9", "#b6f5cd", "#cfe4ff", "#a9cbff", "#ffe9c4"].map((tint) => new Color(tint));
const pickTint = () => TINTS[Math.floor(Math.random() * TINTS.length)];

/** The Milky Way is a flat disc that we see from the inside, so it is a band around the whole sky. */
const BAND = new Vector3(0.6, 0.73, -0.32).normalize();
const FAR = 60;

const starShader = {
  vertexShader: /* glsl */ `
    attribute float size;
    attribute float seed;
    attribute float cross;
    attribute vec3 tint;
    uniform float time, ratio;
    varying vec3 starTint;
    varying float shine;
    varying float hasCross;

    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      // Every star twinkles at its own speed. Most only a little, some a lot.
      float restless = 0.18 + 0.55 * pow(fract(seed * 7.3), 3.0);
      shine = 1.0 - restless * (0.5 + 0.5 * sin(time * (0.7 + 3.5 * fract(seed * 13.7)) + seed * 90.0));
      starTint = tint;
      hasCross = cross;
      gl_PointSize = max(1.5, size * ratio * (hasCross > 0.5 ? 0.75 + 0.25 * shine : 1.0));
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float strength;
    varying vec3 starTint;
    varying float shine;
    varying float hasCross;

    void main() {
      vec2 spot = gl_PointCoord * 2.0 - 1.0;
      float far = dot(spot, spot);
      float light = exp(-far * 3.2);
      if (hasCross > 0.5) {
        // A small core, a soft glow, and four thin rays, like in a photo from a telescope.
        vec2 side = abs(spot);
        float rays = exp(-side.x * 38.0 - side.y * 4.2) + exp(-side.y * 38.0 - side.x * 4.2);
        light = exp(-far * 90.0) + 0.16 * exp(-far * 9.0) + 0.75 * rays * (1.0 - smoothstep(0.6, 1.0, max(side.x, side.y)));
      }
      gl_FragColor = vec4(mix(starTint, vec3(1.0), light * 0.5 * max(starTint.r, max(starTint.g, starTint.b))), light * shine * strength);
      #include <colorspace_fragment>
    }
  `,
};

/** Soft chance, that makes clouds. */
const NOISE = /* glsl */ `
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

/** The clouds are painted once into a picture. Painting them again for every frame would make phones slow. */
const cloudPainter = /* glsl */ `
  uniform vec3 band;
  varying vec2 spot;

${NOISE}

  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    // Clouds that bend other clouds look like gas.
    vec3 bent = way * 2.2 + 1.6 * vec3(cloud(way * 1.7), cloud(way * 1.7 + 5.2), cloud(way * 1.7 + 9.4));
    float gas = smoothstep(0.47, 0.8, cloud(bent));
    // Thin bright threads inside the gas.
    float thread = pow(1.0 - abs(2.0 * cloud(bent * 1.9 + 3.0) - 1.0), 9.0);
    float across = dot(way, band) + 0.13 * (cloud(way * 2.6) - 0.5);
    float river = exp(-across * across * 48.0);
    // Dark dust hides the middle of the Milky Way.
    float dust = smoothstep(0.45, 0.62, cloud(way * 5.5 + bent)) * exp(-across * across * 300.0);
    float grain = cloud(way * 9.0 + bent * 1.5);

    vec3 green = vec3(0.04, 0.44, 0.3), blue = vec3(0.07, 0.26, 0.62), violet = vec3(0.4, 0.16, 0.56), warm = vec3(0.72, 0.6, 0.44);
    vec3 colour = mix(green, blue, smoothstep(0.42, 0.56, cloud(way * 1.5 + 20.0)));
    colour = mix(colour, violet, smoothstep(0.52, 0.66, cloud(way * 1.8 + 40.0)));
    vec3 sum = colour * gas * (0.3 + 0.75 * thread) * (0.55 + 0.7 * river);
    sum += mix(colour, warm, 0.5) * river * (0.04 + 1.5 * grain * grain) * (1.0 - 0.88 * dust);
    gl_FragColor = vec4(sum * 0.66, 1.0);
  }
`;

function paintClouds(renderer: WebGLRenderer) {
  // A phone paints a smaller picture. The clouds are soft, so nobody can see it.
  const width = window.innerWidth < 768 ? 1024 : 1536;
  const target = new WebGLRenderTarget(width, width / 2, { depthBuffer: false, magFilter: LinearFilter, minFilter: LinearFilter, wrapS: RepeatWrapping });
  const paint = new ShaderMaterial({
    vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: cloudPainter,
    uniforms: { band: { value: BAND } },
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), paint);
  const scene = new Scene();
  scene.add(sheet);
  renderer.setRenderTarget(target);
  renderer.render(scene, new OrthographicCamera());
  renderer.setRenderTarget(null);
  sheet.geometry.dispose();
  paint.dispose();
  return target;
}

/** A place on the sky, in this direction. */
const onSky = (x: number, y: number, z: number, far = FAR) => new Vector3(x, y, z).normalize().multiplyScalar(far);

function randomWay() {
  const up = Math.random() * 2 - 1;
  const angle = Math.random() * Math.PI * 2;
  const flat = Math.sqrt(1 - up * up);
  return new Vector3(Math.cos(angle) * flat, up, Math.sin(angle) * flat);
}

/** Many small stars, few big ones, and most of them in the band of the Milky Way. */
export function createStars(): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < 8600; i++) {
    const way = randomWay();
    if (i % 5 < 3) {
      // Pulls the star towards the band. The middle of the band is the most crowded.
      const height = way.dot(BAND);
      way.addScaledVector(BAND, height * Math.abs(height) * 0.32 - height).normalize();
    }
    const luck = Math.random();
    stars.push({ place: way.multiplyScalar(FAR), size: 1.9 + 5.5 * luck ** 9 + 1.3 * Math.random(), tint: pickTint() });
  }
  for (let i = 0; i < 90; i++) {
    stars.push({ place: randomWay().multiplyScalar(FAR), size: 18 + 42 * Math.random() ** 3, tint: pickTint(), hasCross: true });
  }
  return stars;
}

/** A far galaxy with arms, seen from the side. */
export function createGalaxy(size: number, arms: number, tint: string): Star[] {
  const [edge, core] = [new Color(tint), new Color("#ffe6bd")];
  const stars = Array.from({ length: 1100 }, (_, i): Star => {
    const far = Math.random() ** 0.75;
    const angle = ((i % arms) / arms) * Math.PI * 2 + far * 5.2 + (Math.random() - 0.5) * (0.9 - 0.45 * far);
    const thick = (Math.random() - 0.5) * 0.1 * (1.2 - far);
    return {
      place: new Vector3(Math.cos(angle) * far, thick, Math.sin(angle) * far).multiplyScalar(size),
      size: 1.9 + Math.random() * 1.4,
      tint: core.clone().lerp(edge, Math.min(1, far * 1.7)).multiplyScalar(1 - 0.35 * far),
    };
  });
  // The bright middle.
  for (const width of [46, 20]) stars.push({ place: new Vector3(), size: width * (size / 5), tint: core.clone().multiplyScalar(width > 30 ? 0.4 : 0.9) });
  return stars;
}

type Planet = { at: Vector3; radius: number; land: string; light: string; hasRings: boolean };

/** All planets get their light from the same side. */
const SUN = new Vector3(-0.7, 0.55, 0.45).normalize();

/** The rings of a planet: thousands of small stones, without the ones behind the planet. */
export function createRings({ at, radius }: Planet): Star[] {
  const toUs = at.clone().normalize().negate();
  const stone = new Color("#ffe6c4");
  const axis = new Vector3(0.32, 1, 0.42).normalize();
  const a = new Vector3(1, 0, 0).cross(axis).normalize();
  const b = new Vector3().crossVectors(axis, a);
  const stars: Star[] = [];
  for (let i = 0; i < 5200; i++) {
    const far = 1.42 + 0.95 * Math.random();
    // The gap in the rings.
    if (far > 1.84 && far < 1.93) continue;
    const angle = Math.random() * Math.PI * 2;
    const place = a.clone().multiplyScalar(Math.cos(angle) * far).addScaledVector(b, Math.sin(angle) * far);
    const depth = place.dot(toUs);
    if (depth < 0 && place.clone().addScaledVector(toUs, -depth).length() < 1) continue;
    // The planet throws its shadow on the rings.
    const along = place.dot(SUN);
    const isShaded = along < 0 && place.clone().addScaledVector(SUN, -along).length() < 1;
    const groove = 0.5 + 0.5 * Math.sin(far * 60);
    stars.push({ place: place.multiplyScalar(radius), size: 1.7, tint: stone.clone().multiplyScalar(isShaded ? 0.05 : 0.3 + 0.5 * groove) });
  }
  return stars;
}

/** The planet itself: day and night, belts of clouds, and a thin shine of air at the edge. */
function createBall({ radius, land, light }: Planet, ground: string) {
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 way, toUs;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        way = normalize(position);
        toUs = normalize((inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - position);
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 land, light, ground, sun;
      varying vec3 way, toUs;
      ${NOISE}
      void main() {
        vec3 w = normalize(way);
        float day = smoothstep(-0.12, 0.95, dot(w, sun));
        float swirl = cloud(vec3(w.x * 2.0, w.y * 9.0, w.z * 2.0) + 2.0 * cloud(w * 3.0));
        float belts = 0.5 + 0.5 * sin(w.y * 17.0 + swirl * 5.0);
        vec3 surface = mix(land, light, clamp(0.12 + 0.55 * belts * swirl + 0.45 * day * day, 0.0, 1.0));
        float edge = pow(1.0 - max(0.0, dot(w, normalize(toUs))), 3.5);
        vec3 colour = ground + surface * day * 0.85 + light * edge * (0.08 + 0.7 * day);
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }
    `,
    uniforms: { land: { value: new Color(land) }, light: { value: new Color(light) }, ground: { value: new Color(ground) }, sun: { value: SUN } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
  const ball = new Mesh(new SphereGeometry(radius, 48, 32), material);
  ball.renderOrder = -6;
  return ball;
}

const TRAIL = 44;

/** The universe around everything on the dark side: stars, clouds, galaxies, planets and shooting stars. */
export function createSky(renderer: WebGLRenderer, ground: string) {
  const group = new Group();
  const uniforms = { time: { value: 0 }, ratio: { value: 1 }, strength: { value: 1 } };
  const material = new ShaderMaterial({ ...starShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });

  function toPoints(stars: Star[], order: number) {
    const geometry = new BufferGeometry();
    const fill = (name: string, width: number, read: (star: Star) => number[]) =>
      geometry.setAttribute(name, new BufferAttribute(Float32Array.from(stars.flatMap(read)), width));
    fill("position", 3, ({ place }) => place.toArray());
    fill("tint", 3, ({ tint }) => tint.toArray());
    fill("size", 1, ({ size }) => [size]);
    fill("cross", 1, ({ hasCross }) => [hasCross ? 1 : 0]);
    fill("seed", 1, () => [Math.random()]);
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = order;
    return points;
  }

  // Clouds, behind everything.
  const clouds = paintClouds(renderer);
  const dome = new Mesh(
    new SphereGeometry(70, 48, 24),
    new ShaderMaterial({
      vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D clouds;
        uniform float strength;
        varying vec3 way;
        void main() {
          vec3 w = normalize(way);
          vec2 spot = vec2(atan(w.x, w.z) / 6.2831853 + 0.5, asin(w.y) / 3.1415927 + 0.5);
          vec3 colour = texture2D(clouds, spot).rgb * strength;
          // A little noise hides the steps between dark colours.
          colour += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
          float most = max(0.0001, max(colour.r, max(colour.g, colour.b)));
          gl_FragColor = vec4(colour / most, most);
        }
      `,
      uniforms: { clouds: { value: clouds.texture }, strength: uniforms.strength },
      side: BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    }),
  );
  dome.renderOrder = -9;
  group.add(dome, toPoints(createStars(), -8));

  // Galaxies. Each one leans in its own way.
  const galaxies = [
    { at: onSky(0.5, 0.02, -1), size: 5.4, arms: 2, tint: "#9fd0ff", lean: [1.05, 0.35] },
    { at: onSky(0.05, -0.42, -1), size: 3.6, arms: 3, tint: "#a6f7cb", lean: [0.7, -0.6] },
    { at: onSky(1, -0.35, 0.25), size: 6.4, arms: 2, tint: "#a6f7cb", lean: [0.5, 0.9] },
    { at: onSky(-1, 0.1, 0.35), size: 5, arms: 4, tint: "#cbb8ff", lean: [1.2, 0.4] },
    { at: onSky(0.1, -0.25, 1), size: 5.8, arms: 2, tint: "#9fd0ff", lean: [0.9, -0.3] },
  ].map(({ at, size, arms, tint, lean }) => {
    const disc = toPoints(createGalaxy(size, arms, tint), -7);
    const stand = new Group();
    stand.position.copy(at);
    stand.rotation.set(lean[0], 0, lean[1]);
    stand.add(disc);
    group.add(stand);
    return disc;
  });

  // Planets. Each one stands where a visitor looks: over the line, in Substorm, and in the other two.
  const planets: Planet[] = [
    { at: onSky(0.07, 0.19, -1, 46), radius: 2.5, land: "#1f8f66", light: "#c9ffe0", hasRings: true },
    { at: onSky(-0.62, -0.59, -0.52, 46), radius: 2, land: "#2f6fb0", light: "#d6ecff", hasRings: false },
    { at: onSky(0.93, 0.02, -0.42, 46), radius: 3.6, land: "#a8743a", light: "#ffe9c4", hasRings: true },
    // Only for phones: small, and in the corner that is empty.
    { at: onSky(-0.085, -0.345, -1, 46), radius: 0.85, land: "#1f8f66", light: "#c9ffe0", hasRings: true },
  ];
  const stands = planets.map((planet) => {
    const stand = new Group();
    stand.add(createBall(planet, ground));
    if (planet.hasRings) stand.add(toPoints(createRings(planet), -5));
    stand.position.copy(planet.at);
    group.add(stand);
    return stand;
  });

  // One shooting star, that is used again and again.
  const trail = toPoints(
    Array.from({ length: TRAIL }, (_, i) => ({ place: new Vector3(), size: 5.5 * (1 - i / TRAIL) + 1, tint: new Color("#e9fff4").multiplyScalar((1 - i / TRAIL) ** 1.6) })),
    -4,
  );
  trail.visible = false;
  group.add(trail);
  const [from, path] = [new Vector3(), new Vector3()];
  let startsAt = 4;

  function fly(time: number, camera: PerspectiveCamera) {
    const passed = (time - startsAt) / 0.95;
    if (passed < 0) return;
    if (!trail.visible) {
      // Somewhere in the upper half of what we see now, and always downwards.
      const side = Math.random() < 0.5 ? -1 : 1;
      from.set(-side * (4 + Math.random() * 14), 6 + Math.random() * 9, -48).applyQuaternion(camera.quaternion);
      path.set(side * (13 + Math.random() * 8), -6 - Math.random() * 6, 0).applyQuaternion(camera.quaternion);
      trail.visible = true;
    }
    if (passed > 1.35) {
      trail.visible = false;
      startsAt = time + 5 + Math.random() * 7;
      return;
    }
    const places = trail.geometry.getAttribute("position") as BufferAttribute;
    const spot = new Vector3();
    for (let i = 0; i < TRAIL; i++) {
      const share = Math.min(1, Math.max(0, passed - (i / TRAIL) * 0.35));
      spot.copy(from).addScaledVector(path, share);
      places.setXYZ(i, spot.x, spot.y, spot.z);
    }
    places.needsUpdate = true;
  }

  return {
    group,
    /** A phone has little room beside the shapes, so it gets fewer things. */
    fit(isTall: boolean) {
      stands.forEach((stand, i) => (stand.visible = isTall === (i === stands.length - 1)));
      galaxies[1].visible = !isTall;
    },
    /** Call it once for every frame. The sky comes along with the camera, because it is so far away. */
    update(time: number, camera: PerspectiveCamera, ratio: number, strength: number) {
      uniforms.time.value = time;
      uniforms.ratio.value = ratio;
      uniforms.strength.value = strength;
      group.position.copy(camera.position).multiplyScalar(0.92);
      galaxies.forEach((galaxy, i) => (galaxy.rotation.y = time * (i % 2 ? -0.02 : 0.025)));
      fly(time, camera);
    },
    dispose() {
      group.traverse((thing) => {
        if (thing instanceof Points || thing instanceof Mesh) {
          thing.geometry.dispose();
          thing.material.dispose();
        }
      });
      clouds.dispose();
    },
  };
}
