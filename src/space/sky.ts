import {
  BufferAttribute,
  Color,
  Group,
  Mesh,
  type PerspectiveCamera,
  Points,
  Sprite,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";
import { constellations, createConstellation } from "./constellations";
import { createJupiter, JUPITER_REACH } from "./jupiter";
import { createMoon } from "./moon";
import { createNeutronStars } from "./neutron-stars";
import { NOISE } from "./paint";
import { createWebb } from "./webb";
import { createClouds, createStarPainter, createStars, FAR, type Star } from "./stars";

/** A place on the sky, in this direction. */
const onSky = (x: number, y: number, z: number, far = FAR) => new Vector3(x, y, z).normalize().multiplyScalar(far);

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

/** Where the moon is on the sky, and how big: for a wide screen, and for a phone. */
const MOON = {
  wide: { at: onSky(-0.38, -0.44, -1, 46), radius: 2.9 },
  tall: { at: onSky(-0.115, 0.05, -1, 46), radius: 1.5 },
};
/** Something in the sky that moves by itself. The size is half the width of its sheet. */
type Wonder = {
  sheet: Mesh;
  update: (time: number) => void;
  /** For something that is painted in parts. It stays hidden until it is finished. */
  isReady?: () => boolean;
  dispose?: () => void;
  wide: { at: Vector3; size: number };
  tall?: { at: Vector3; size: number };
};
const TRAIL = 44;

/** The universe around everything on the dark side: stars, clouds, galaxies, planets and shooting stars. */
export function createSky(renderer: WebGLRenderer, ground: string, font: string) {
  const group = new Group();
  const { uniforms, toPoints } = createStarPainter();
  const clouds = createClouds(renderer, uniforms.strength);
  group.add(clouds.dome, toPoints(createStars(), -8));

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

  const moon = createMoon(renderer, -5);
  let moonSize = MOON.wide.radius;
  group.add(moon.sheet);

  // Constellations, with the real places of their stars.
  const { orion, bigDipper, cassiopeia, cygnus } = constellations;
  const drawn = [
    { one: orion, way: onSky(1, 0.02, -0.62, 1), size: 0.85, lean: -0.2 },
    { one: bigDipper, way: onSky(-0.95, 0.32, -0.75, 1), size: 0.8, lean: 0.25 },
    { one: cassiopeia, way: onSky(-0.37, 0.03, -1, 1), size: 0.8, lean: 0.15 },
    { one: cygnus, way: onSky(-0.3, 0.3, 1, 1), size: 0.8, lean: 0.4 },
  ].map(({ one, way, size, lean }) => createConstellation(one, way, size, lean, font));
  for (const { stars, group: name } of drawn) group.add(toPoints(stars, -7), name);

  // Things that move. Each one has a place for a wide screen, and some have one for a phone.
  const wonders: Wonder[] = [
    { ...createJupiter(renderer, -5), wide: { at: onSky(0.5, -0.33, -1, 46), size: 2.3 * JUPITER_REACH } },
    { ...createWebb(-4), wide: { at: onSky(-0.17, 0.115, -1, 46), size: 2.6 }, tall: { at: onSky(0.06, -0.085, -1, 46), size: 1.5 } },
    { ...createNeutronStars(-5), wide: { at: onSky(0.24, -0.4, -1, 46), size: 5 } },
  ];
  for (const { sheet } of wonders) group.add(sheet);
  /** What there is room for on this screen. */
  const shown = new Map<Mesh, boolean>();
  const isReady = () => moon.isReady() && wonders.every((one) => !shown.get(one.sheet) || !one.isReady || one.isReady());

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
    /** False while something is still being painted. Then the sky needs another frame. */
    isReady,
    /** A phone has little room beside the shapes, so it gets fewer things. */
    fit(isTall: boolean) {
      stands.forEach((stand, i) => (stand.visible = isTall === (i === stands.length - 1)));
      galaxies[1].visible = !isTall;
      const { at, radius } = isTall ? MOON.tall : MOON.wide;
      moon.sheet.position.copy(at);
      moon.sheet.scale.setScalar(radius * 1.5);
      moonSize = radius;
      for (const { sheet, wide, tall } of wonders) {
        const stand = isTall ? tall : wide;
        shown.set(sheet, Boolean(stand));
        if (!stand) continue;
        sheet.position.copy(stand.at);
        sheet.scale.setScalar(stand.size);
      }
    },
    /** Call it once for every frame. The sky comes along with the camera, because it is so far away. */
    update(time: number, camera: PerspectiveCamera, ratio: number, strength: number, pixel: number) {
      uniforms.time.value = time;
      uniforms.ratio.value = ratio;
      uniforms.strength.value = strength;
      group.position.copy(camera.position).multiplyScalar(0.92);
      galaxies.forEach((galaxy, i) => (galaxy.rotation.y = time * (i % 2 ? -0.02 : 0.025)));
      for (const { sheet, update, isReady: isPainted } of wonders) {
        if (!shown.get(sheet)) {
          sheet.visible = false;
          continue;
        }
        sheet.quaternion.copy(camera.quaternion);
        update(time);
        sheet.visible = isPainted?.() ?? true;
      }
      moon.sheet.quaternion.copy(camera.quaternion);
      // "pixel" is how many pixels a length of 1 is, at a distance of 1.
      moon.update(time, (moonSize * pixel) / 46);
      moon.sheet.visible = moon.isReady();
      fly(time, camera);
    },
    dispose() {
      group.traverse((thing) => {
        if (thing instanceof Points || thing instanceof Mesh) {
          thing.geometry.dispose();
          thing.material.dispose();
        }
      });
      for (const { group: name } of drawn) {
        for (const { material } of name.children as Sprite[]) {
          material.map?.dispose();
          material.dispose();
        }
      }
      for (const { dispose } of wonders) dispose?.();
      clouds.dispose();
      moon.dispose();
    },
  };
}
