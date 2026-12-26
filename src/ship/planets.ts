import { AdditiveBlending, BackSide, Color, Group, LinearMipmapLinearFilter, Mesh, RepeatWrapping, ShaderMaterial, SphereGeometry, Texture, TextureLoader, Vector3, type WebGLRenderer } from "three";
import { NOISE, paintInParts } from "@/space/paint";

const ballShader = /* glsl */ `
  varying vec3 way, away, toUs;
  varying mat3 turned;
  void main() {
    turned = mat3(modelMatrix);
    way = normalize(position);
    vec4 world = modelMatrix * vec4(position, 1.0);
    away = normalize(mat3(modelMatrix) * normal);
    toUs = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const onMap = /* glsl */ `
  vec2 onMap(vec3 way) { return vec2(atan(way.x, way.z) / 6.2831853 + 0.5, asin(clamp(way.y, -1.0, 1.0)) / 3.1415927 + 0.5); }
  // Where the map meets itself, the graphics card would pick a much too small picture.
  vec4 read(sampler2D map, vec2 uv) {
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + 0.5);
    dy.x -= floor(dy.x + 0.5);
    return textureGrad(map, uv, dx, dy);
  }
`;

const place = /* glsl */ `
  float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
  vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
`;

/** The air around a planet: a shell that only shines at the edge, and only where the sun is. */
function createAir(size: number, tint: string, sun: { value: Vector3 }, strength: number) {
  const air = new Mesh(
    new SphereGeometry(size, 96, 64),
    new ShaderMaterial({
      vertexShader: ballShader,
      fragmentShader: /* glsl */ `
        uniform vec3 tint, sun;
        uniform float strength;
        varying vec3 way, away, toUs;
        void main() {
          float edge = -dot(normalize(away), normalize(toUs));
          float day = smoothstep(-0.35, 0.45, dot(normalize(away), sun));
          gl_FragColor = vec4(tint, strength * day * smoothstep(0.0, 0.42, edge) * smoothstep(0.0, 0.2, edge));
        }
      `,
      uniforms: { tint: { value: new Color(tint) }, sun, strength: { value: strength } },
      side: BackSide,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  air.renderOrder = -3;
  return air;
}

/** A globe that is painted in strips, so that the page never stands still. */
function createGlobe(renderer: WebGLRenderer, painter: string, uniforms: Record<string, { value: unknown }>, shader: string, own: Record<string, { value: unknown }>, width: number) {
  const { target, paintPart } = paintInParts(
    renderer,
    { width, height: width / 2, fragmentShader: painter, uniforms, options: { wrapS: RepeatWrapping, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, anisotropy: 8 } },
    16,
  );
  const ball = new Mesh(new SphereGeometry(1, 96, 64), new ShaderMaterial({ vertexShader: ballShader, fragmentShader: shader, uniforms: { map: { value: target.texture }, ...own } }));
  ball.renderOrder = -4;
  return { ball, paintPart, dispose: () => target.dispose() };
}

/** The Earth, with its real coastlines. "width" is how many pixels its map has from west to east. */
export function createEarth(renderer: WebGLRenderer, landAddress: string, width: number, onReady: () => void) {
  const sun = { value: new Vector3(1, 0, 0) };
  const time = { value: 0 };
  const land = { value: null as Texture | null };
  const { ball, paintPart, dispose } = createGlobe(
    renderer,
    /* glsl */ `
      ${NOISE}
      uniform sampler2D land;
      void main() {
        ${place}
        float ground = texture2D(land, spot).r;
        float latitude = abs(up);
        // Clouds follow the winds, so they are long from west to east, and turn around low pressure.
        vec3 bent = way + 0.16 * vec3(cloud(way * 3.0), cloud(way * 3.0 + 4.0), cloud(way * 3.0 + 9.0));
        vec3 wind = vec3(bent.x * 3.4, bent.y * 7.5, bent.z * 3.4);
        float belt = 0.09 * sin(latitude * 8.0 + 1.6);
        float clouds = smoothstep(0.47, 0.78, cloud(wind + 1.9 * cloud(bent * 4.5)) + belt);
        clouds *= 0.55 + 0.75 * cloud(bent * 24.0);
        // Deserts lie at 20 to 30 degrees, on both sides of the equator.
        float dry = smoothstep(0.25, 0.08, abs(latitude - 0.41)) * smoothstep(0.3, 0.52, cloud(way * 3.0 + 2.0) + (up > 0.0 ? 0.14 : -0.04));
        dry *= 0.62 + 0.75 * cloud(way * 16.0);
        dry = max(dry, 0.55 * smoothstep(0.42, 0.62, cloud(way * 9.0 + 30.0)));
        float cities = ground * smoothstep(0.62, 0.86, noise(way * 170.0)) * smoothstep(0.44, 0.62, cloud(way * 7.0 + 20.0)) * step(latitude, 1.08);
        gl_FragColor = vec4(ground, clouds, dry, cities);
      }
    `,
    { land },
    /* glsl */ `
      ${onMap}
      uniform sampler2D map;
      uniform vec3 sun;
      uniform float time;
      varying vec3 way, away, toUs;
      void main() {
        vec3 w = normalize(way), outward = normalize(away), us = normalize(toUs);
        vec2 uv = onMap(w);
        vec4 here = read(map, uv);
        float drift = time * 0.00035;
        float clouds = read(map, uv + vec2(drift, 0.0)).g;
        float fine = read(map, uv * vec2(7.0, 5.0) + vec2(drift * 3.0, 0.2)).g;
        clouds = clamp(clouds * (0.72 + 0.7 * fine), 0.0, 1.0);
        float fall = dot(outward, sun), day = smoothstep(-0.1, 0.3, fall) * (0.25 + 0.95 * max(0.0, fall));
        float latitude = abs(asin(w.y));
        vec3 forest = mix(vec3(0.018, 0.055, 0.016), vec3(0.055, 0.095, 0.028), fine);
        vec3 ground = mix(forest, vec3(0.36, 0.235, 0.115), here.b);
        ground = mix(ground, vec3(0.32, 0.3, 0.24), smoothstep(0.95, 1.1, latitude));
        vec3 sea = mix(vec3(0.004, 0.022, 0.085), vec3(0.008, 0.052, 0.14), 0.4 + 0.6 * fine);
        vec3 surface = mix(sea, ground, smoothstep(0.3, 0.7, here.r));
        surface = mix(surface, vec3(0.86, 0.92, 0.97), smoothstep(1.2, 1.3, latitude + 0.1 * here.g) * (0.35 + 0.65 * here.r));
        // The clouds throw a shadow on the ground, away from the sun.
        float shadow = read(map, uv + vec2(drift - 0.004, 0.002)).g;
        surface *= 1.0 - 0.45 * shadow * (1.0 - clouds);
        // The sea is a mirror for the sun.
        float mirror = pow(max(0.0, dot(normalize(sun + us), outward)), 70.0) * (1.0 - here.r) * (1.0 - clouds);
        vec3 colour = mix(surface, vec3(0.95), clouds * 0.92) * day * 1.35 + vec3(1.0, 0.86, 0.62) * mirror * 0.9;
        float dusk = smoothstep(-0.16, 0.02, fall) * smoothstep(0.24, 0.02, fall);
        colour += vec3(0.9, 0.34, 0.12) * dusk * 0.035 * (0.4 + clouds);
        colour += mix(surface, vec3(0.6), clouds * 0.6) * vec3(0.018, 0.026, 0.04);
        colour += vec3(1.0, 0.68, 0.3) * here.a * (1.0 - 0.85 * clouds) * smoothstep(0.02, -0.16, fall) * 1.1;
        float edge = 1.0 - max(0.0, dot(outward, us));
        colour += vec3(0.24, 0.52, 1.0) * (pow(edge, 3.2) * 0.8 + 0.035) * smoothstep(-0.25, 0.4, fall);
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }
    `,
    { sun, time },
    width,
  );
  const root = new Group();
  root.add(ball, createAir(1.035, "#5aa5ff", sun, 1.15));
  root.visible = false;
  // The axis leans 23.4 degrees.
  root.rotation.z = -0.41;
  let isPainted = false;
  const use = (picture: Texture) => {
    land.value = picture;
    onReady();
  };
  // If the map never arrives, the planet only has a sea. That is better than a hole in the sky.
  new TextureLoader().load(landAddress, use, undefined, () => use(new Texture()));
  return {
    root,
    sun: sun.value,
    isReady: () => isPainted,
    /** Has the map of the land arrived? */
    isLoaded: () => land.value !== null,
    /** Paints one strip more. */
    paint() {
      if (!land.value || isPainted) return;
      isPainted = paintPart();
      root.visible = isPainted;
    },
    /** Turns this longitude towards us. */
    turnTo: (longitude: number) => (ball.rotation.y = (-longitude * Math.PI) / 180),
    update: (now: number) => (time.value = now),
    dispose() {
      land.value?.dispose();
      dispose();
    },
  };
}

/** Dark ground, bright ground, basins and volcanoes on Mars: latitude, longitude and radius in degrees, and how strong. */
const DARK = [[8.4, 69.5, 9, 1], [45, -22, 17, 0.8], [-2, -5, 9, 0.9], [-4, -25, 12, 0.7], [-32, 150, 20, 0.7], [-34, -160, 22, 0.75], [-28, 20, 18, 0.65], [-25, 95, 16, 0.6], [-28, -85, 12, 0.5], [62, 120, 22, 0.45], [60, -120, 24, 0.4]];
const BRIGHT = [[-42, 70, 19, 0.9], [22, 25, 22, 0.45], [5, -115, 26, 0.5], [22, 145, 16, 0.4], [-50, -43, 8, 0.6]];
const VOLCANOES = [[18.6, -133.8, 5.4, 1], [11.9, -104.5, 3.6, 0.75], [1.5, -112.8, 3.3, 0.7], [-8.3, -120, 3.9, 0.75], [25, 147, 2.8, 0.5]];

/** Mars, with Olympus Mons, the canyon Valles Marineris, the dark plains and the white poles where they really are. */
export function createMars(renderer: WebGLRenderer, width: number) {
  const sun = { value: new Vector3(1, 0, 0) };
  const list = (spots: number[][]) =>
    spots.map(([latitude, longitude, size, strength]) => {
      const [up, around] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
      return `vec4[2](vec4(${[Math.cos(up) * Math.sin(around), Math.sin(up), Math.cos(up) * Math.cos(around), (size * Math.PI) / 180].map((one) => one.toFixed(4)).join(", ")}), vec4(${strength.toFixed(2)}))`;
    });
  const each = (spots: number[][], use: string) =>
    list(spots)
      .map((spot) => `{ vec4 one[2] = ${spot}; float far = acos(clamp(dot(way, one[0].xyz), -1.0, 1.0)) / one[0].w; float much = one[1].x; ${use} }`)
      .join("\n");
  const { ball, paintPart, dispose } = createGlobe(
    renderer,
    /* glsl */ `
      ${NOISE}
      vec3 luck(vec3 cell) { return fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453); }
      /** Round holes with a raised edge. */
      float craters(vec3 at) {
        vec3 cell = floor(at);
        float height = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
          vec3 here = cell + vec3(x, y, z), chance = luck(here);
          float far = distance(at, here + chance) / (0.12 + 0.34 * chance.x * chance.y);
          height += step(0.45, chance.z) * (smoothstep(1.0, 0.55, far) * -0.6 + 0.45 * exp(-pow((far - 1.0) * 5.0, 2.0)));
        }
        return height;
      }
      void main() {
        ${place}
        float rough = cloud(way * 6.0 + cloud(way * 9.0)), fine = cloud(way * 34.0);
        float bend = 0.75 * (cloud(way * 4.0 + 3.0) - 0.5) + 0.5 * (cloud(way * 13.0) - 0.5) + 0.25 * (cloud(way * 40.0) - 0.5);
        float tone = 0.58 + 0.25 * (rough - 0.5) + 0.16 * (fine - 0.5);
        float height = 0.42 + 0.3 * (rough - 0.5) + 0.12 * (fine - 0.5);
        float old = smoothstep(0.35, -0.15, up + 0.4 * bend);
        height += (0.09 * craters(way * 9.0) + 0.06 * craters(way * 21.0) + 0.035 * craters(way * 46.0)) * (0.25 + 0.75 * old);
        ${each(DARK, "tone -= 0.4 * much * smoothstep(1.35, 0.4, far + bend * 2.6);")}
        ${each(BRIGHT, "tone += 0.24 * much * smoothstep(1.2, 0.5, far + bend); height -= 0.12 * much * smoothstep(1.1, 0.7, far);")}
        ${each(VOLCANOES, `
          height += 0.62 * much * pow(max(0.0, 1.0 - far), 1.25) - 0.3 * much * smoothstep(0.17, 0.12, far);
          tone += 0.09 * much * smoothstep(1.3, 0.2, far) - 0.1 * much * exp(-pow((far - 1.02) * 9.0, 2.0));`)}
        // Valles Marineris: 4,000 kilometres long, and up to 7 deep.
        float longitude = degrees(around), latitude = degrees(up);
        float share = (longitude + 97.0) / 58.0;
        float middle = -5.5 - 8.0 * share * share + 1.6 * sin(share * 9.0) + 3.4 * bend;
        float wide = (0.55 + 1.5 * exp(-pow((share - 0.5) * 3.2, 2.0))) * (0.45 + 1.1 * cloud(way * 26.0 + 4.0));
        float canyon = smoothstep(1.25, 0.72, abs(latitude - middle) / wide) * smoothstep(-0.03, 0.06, share) * smoothstep(1.08, 0.86, share);
        float side = smoothstep(1.2, 0.7, abs(latitude - middle - 3.1) / (wide * 0.45)) * smoothstep(0.3, 0.4, share) * smoothstep(0.62, 0.52, share);
        canyon = max(canyon, side);
        height -= 0.36 * canyon;
        tone -= 0.2 * canyon;
        float ice = smoothstep(80.5, 83.0, latitude + 12.0 * bend) + smoothstep(-84.0, -86.5, latitude + 9.0 * bend);
        gl_FragColor = vec4(clamp(tone, 0.0, 1.0), clamp(height, 0.0, 1.0), clamp(ice, 0.0, 1.0), 1.0);
      }
    `,
    {},
    /* glsl */ `
      ${onMap}
      uniform sampler2D map;
      uniform vec3 sun;
      varying vec3 way, away, toUs;
      varying mat3 turned;
      void main() {
        vec3 w = normalize(way), outward = normalize(away), us = normalize(toUs);
        vec2 uv = onMap(w);
        vec4 here = read(map, uv);
        // The slope of the ground, from the height around this point.
        vec2 far = vec2(0.5, 1.0) / 1400.0;
        float east = read(map, uv + vec2(far.x, 0.0)).g - read(map, uv - vec2(far.x, 0.0)).g;
        float north = read(map, uv + vec2(0.0, far.y)).g - read(map, uv - vec2(0.0, far.y)).g;
        vec3 toEast = normalize(vec3(w.z, 0.0, -w.x)), toNorth = cross(w, toEast);
        vec3 slope = normalize(turned * (w - 3.6 * (toEast * east + toNorth * north)));
        float fine = read(map, uv * vec2(6.0, 5.0)).g;
        float fall = dot(outward, sun), light = max(0.0, dot(slope, sun)) * smoothstep(-0.06, 0.12, fall);
        vec3 colour = mix(vec3(0.055, 0.026, 0.02), vec3(0.4, 0.135, 0.05), smoothstep(0.16, 0.6, here.r));
        colour = mix(colour, vec3(0.68, 0.32, 0.15), smoothstep(0.56, 0.86, here.r));
        colour *= 0.6 + 0.75 * fine;
        colour = mix(colour, vec3(0.95, 0.93, 0.92), here.b);
        colour *= light * 1.55 + 0.012;
        float edge = 1.0 - max(0.0, dot(outward, us));
        colour += vec3(0.85, 0.5, 0.32) * pow(edge, 3.4) * 0.5 * smoothstep(-0.12, 0.5, fall);
        // On Mars, the light around the sunset is blue.
        colour += vec3(0.25, 0.42, 0.75) * smoothstep(-0.1, 0.0, fall) * smoothstep(0.1, 0.0, fall) * (0.004 + 0.3 * pow(edge, 3.0));
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }
    `,
    { sun },
    width,
  );
  const root = new Group();
  root.add(ball, createAir(1.014, "#e8a070", sun, 0.55));
  root.visible = false;
  root.rotation.z = -0.44;
  let isPainted = false;
  return {
    root,
    sun: sun.value,
    isReady: () => isPainted,
    paint() {
      if (isPainted) return;
      isPainted = paintPart();
    },
    turnTo: (longitude: number) => (ball.rotation.y = (-longitude * Math.PI) / 180),
    dispose,
  };
}
