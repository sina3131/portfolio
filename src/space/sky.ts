import { AdditiveBlending, BufferAttribute, BufferGeometry, Euler, Group, Mesh, type PerspectiveCamera, Points, ShaderMaterial, Vector3, type WebGLRenderer } from "three";
import { createGlobe } from "@/universe/globe";
import { createSky as createUniverse, FAR, nebula } from "@/universe/sky";
import { createConstellations } from "./constellations";
import { createGalaxy } from "./galaxies";
import { createNeutronStars } from "./neutron-stars";

/** All planets get their light from the same side. */
const SUN = new Vector3(-0.62, 0.5, 0.6).normalize();
/** Which part of the real sky is behind the companies: the middle of the Milky Way, from the lower left to the upper right. */
const TURN: [number, number, number] = [-0.16, 0.3, 0.52];

const onSky = (x: number, y: number, z: number, far = FAR) => new Vector3(x, y, z).normalize().multiplyScalar(far);

/** The three moons that keep time together: while Ganymede goes around once, Europa does it twice and Io four times. */
export function placeMoon(moon: number, time: number) {
  const angle = (time / 44) * Math.PI * 2 * 2 ** (2 - moon) + moon * 2.1;
  const far = [2.1, 2.9, 4.1][moon];
  return new Vector3(Math.cos(angle) * far, 0, Math.sin(angle) * far);
}

const TRAIL = 40;

/** One shooting star, that is used again and again. */
function createTrail() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(TRAIL * 3), 3));
  geometry.setAttribute("share", new BufferAttribute(new Float32Array(TRAIL).map((_, i) => 1 - i / TRAIL), 1));
  const ratio = { value: 1 };
  const trail = new Points(
    geometry,
    new ShaderMaterial({
      vertexShader: "attribute float share; uniform float ratio; varying float bright; void main() { bright = share; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (1.4 + 3.2 * share) * ratio; }",
      fragmentShader: "varying float bright; void main() { vec2 at = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(mix(vec3(0.3, 0.6, 1.0), vec3(1.0, 0.95, 0.85), bright) * pow(bright, 2.4) * 3.5 * exp(-dot(at, at) * 3.0), 1.0); }",
      uniforms: { ratio },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    }),
  );
  trail.frustumCulled = false;
  trail.visible = false;
  trail.renderOrder = -70;
  const [from, path, spot] = [new Vector3(), new Vector3(), new Vector3()];
  let startsAt = 6;
  return {
    trail,
    fly(time: number, camera: PerspectiveCamera, sharpness: number) {
      ratio.value = sharpness;
      const passed = (time - startsAt) / 0.8;
      if (passed < 0) return;
      if (!trail.visible) {
        // Somewhere in the upper half of what we see now, and always downwards.
        const side = Math.random() < 0.5 ? -1 : 1;
        from.set(-side * (4 + Math.random() * 14), 8 + Math.random() * 8, -48).applyQuaternion(camera.quaternion);
        path.set(side * (12 + Math.random() * 8), -5 - Math.random() * 6, 0).applyQuaternion(camera.quaternion);
        trail.visible = true;
      }
      if (passed > 1.35) {
        trail.visible = false;
        startsAt = time + 9 + Math.random() * 12;
        return;
      }
      const places = geometry.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < TRAIL; i++) {
        spot.copy(from).addScaledVector(path, Math.min(1, Math.max(0, passed - (i / TRAIL) * 0.35)));
        places.setXYZ(i, spot.x, spot.y, spot.z);
      }
      places.needsUpdate = true;
    },
  };
}

/** The universe around the career: the real sky, our own nebulas, two galaxies, and planets far away. */
export function createSky(renderer: WebGLRenderer, font: string, { isWeak, isSmall, onChange }: { isWeak: boolean; isSmall: boolean; onChange: () => void }) {
  const universe = createUniverse(renderer, {
    turn: TURN,
    nebulas: [
      nebula("oxygen", [-0.9, -0.28, -0.7], 0.5, 5, 0.62),
      nebula("hydrogen", [0.85, 0.42, -0.8], 0.46, 13, 0.5),
      nebula("dust", [1, -0.25, 0.5], 0.6, 27, 0.75),
      nebula("gold", [-0.55, 0.3, 0.9], 0.6, 9, 0.6),
    ],
    milkyWay: 0.42,
    isWeak,
    onChange,
  });
  const group = universe.root;

  const names = createConstellations(font);
  names.setRotationFromEuler(new Euler(...TURN));
  group.add(names);

  const galaxies = [
    createGalaxy(new Vector3(0.44, 0.33, -1), 4.2, [1.02, 0.25], 3, 0.5),
    createGalaxy(new Vector3(-1, 0.3, 0.25), 5.2, [0.85, -0.5], 11, 0.6),
    createGalaxy(new Vector3(0.25, 0.32, 1), 5, [1.1, 0.4], 19, 0.6),
  ];
  group.add(...galaxies);

  const sun = { value: SUN };
  const settings = { isSmall: true, onReady: onChange, sides: 72 };
  const [saturn, jupiter, moon] = (["saturn", "jupiter", "moon"] as const).map((name) => createGlobe(name, sun, { ...settings, isSmall: name !== "moon" || isSmall }));
  saturn.root.rotation.set(0.38, 0, -0.42);
  jupiter.root.rotation.set(0.16, 0, 0.1);
  const io = [0.05, 0.043, 0.07].map((size) => {
    const small = createGlobe("moon", sun, { ...settings, sides: 24 });
    small.root.scale.setScalar(size);
    jupiter.root.add(small.root);
    return small;
  });
  const globes = [saturn, jupiter, moon, ...io];
  // They are drawn after the stars, so that no star shines through them.
  const planets = new Group();
  planets.add(saturn.root, jupiter.root, moon.root);

  const neutron = createNeutronStars(-75);
  neutron.sheet.position.copy(onSky(0.95, -0.42, -0.1, 50));
  neutron.sheet.scale.setScalar(5);
  neutron.sheet.lookAt(0, 0, 0);
  group.add(neutron.sheet);

  const { trail, fly } = createTrail();
  group.add(trail);

  /** Puts a globe on the sky, at this distance. */
  const hang = (globe: typeof saturn, way: Vector3, radius: number) => {
    globe.root.position.copy(way);
    globe.root.scale.setScalar(radius);
  };

  return {
    group,
    planets,
    uniforms: universe.uniforms,
    /** False while something is still loading or being painted. Then the sky needs another frame. */
    isReady: () => universe.isReady() && globes.every((globe) => globe.isReady()),
    finish: universe.finish,
    /** A phone has little room beside the shapes, so its planets are smaller, and in the empty corners. */
    fit(isTall: boolean) {
      hang(saturn, isTall ? onSky(-0.1, 0.33, -1, 46) : onSky(0.115, 0.2, -1, 46), isTall ? 1.25 : 1.55);
      hang(moon, isTall ? onSky(0.13, -0.06, -1, 46) : onSky(-0.33, -0.3, -1, 46), isTall ? 1.05 : 1.7);
      hang(jupiter, isTall ? onSky(-0.75, 0.3, -0.55, 46) : onSky(-0.98, 0.16, 0.1, 46), 3.1);
      galaxies[0].visible = !isTall;
    },
    /** Call it once for every frame. The sky comes along with the camera, because it is so far away. */
    update(time: number, camera: PerspectiveCamera, ratio: number, strength: number) {
      group.position.copy(camera.position);
      planets.position.copy(camera.position);
      universe.update(time, ratio, strength);
      saturn.update(time, time * 0.05);
      jupiter.update(time, time * 0.06);
      // The moon always shows us the same side.
      moon.update(time, Math.atan2(-moon.root.position.x, -moon.root.position.z));
      io.forEach((one, i) => {
        one.root.position.copy(placeMoon(i, time));
        one.update(time, 0);
      });
      neutron.update(time);
      if (!isWeak) fly(time, camera, ratio);
    },
    dispose() {
      universe.dispose();
      for (const globe of globes) globe.dispose();
      for (const one of [group, planets]) {
        one.traverse((thing) => {
          if (!(thing instanceof Mesh || thing instanceof Points)) return;
          thing.geometry.dispose();
          for (const material of [thing.material].flat()) material.dispose();
        });
      }
    },
  };
}
