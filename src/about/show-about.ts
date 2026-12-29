import { AdditiveBlending, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, type Group, Line, Material, Mesh, PCFShadowMap, PerspectiveCamera, Points, Scene, ShaderMaterial, Sprite, Vector3, WebGLRenderer } from "three";
import { createAstronaut, resting } from "@/ship/astronaut";
import { createPaints } from "@/ship/paint";
import { createFollower } from "@/space/motion";
import { createPace } from "@/space/pace";
import { createFilm } from "@/universe/film";
import { createGlobe } from "@/universe/globe";
import { isSmallScreen } from "@/universe/maps";
import { createMirror } from "@/universe/mirror";
import { hasNoGraphicsCard } from "@/universe/power";
import { createSky, nebula } from "@/universe/sky";
import { createHead } from "./head";
import { createHelmet } from "./helmet";
import { createThing, type Thing, type ThingName } from "./things";

const VIEW = 35;
/** One metre of the suit, in this world. */
const METRE = 7.2;
const LONGEST_FRAME = 0.1;
/** Alisina looks a little to the side, like in the photo. Then the eyes look at us. */
const LOOKS_ASIDE = -0.27;
const SUN = new Vector3(-0.72, 0.5, 0.52).normalize();

/** Where the five things are, around Alisina. */
const PLACES: Record<ThingName, [number, number, number]> = {
  landing: [-1.98, 1.36, -0.6],
  languages: [0.02, 2.12, -1.6],
  relay: [1.72, 1.3, -0.6],
  family: [1.98, -0.06, 0.1],
  birth: [-1.8, -0.06, 0.1],
};
const SIZE = 0.43;

type Settings = {
  /** The thing that we are at, or null for the portrait. */
  thing: ThingName | null;
  /** The name of a thing, as an element on the page. */
  findLabel: (thing: ThingName) => HTMLElement | null;
  choose: (thing: ThingName) => void;
};

/** The place in space where Alisina tells about themself. It knows nothing about React. */
export async function showAbout(canvas: HTMLCanvasElement, { thing: first, findLabel, choose }: Settings) {
  const isWeak = hasNoGraphicsCard();
  const isCalm = isWeak || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSmall = isSmallScreen() || isWeak;
  const renderer = new WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const film = createFilm(renderer, { glowing: 0.075, corners: 0.34 });
  const camera = new PerspectiveCamera(VIEW, 1, 0.05, 200);
  const [stars, scene] = [new Scene(), new Scene()];
  const pace = createPace(renderer);
  const getRatio = () => (isWeak ? 1 : pace.getRatio());

  let here = first;
  let isGone = false;
  let isVisible = true;
  let frame = 0;
  let clock = 0;
  let lastTime = 0;
  let width = 0;
  let height = 0;
  const requestDraw = () => {
    if (isVisible && !isGone) frame ||= requestAnimationFrame(draw);
  };

  // ---- The place ----

  const sky = createSky(renderer, {
    turn: [0.5, -2.2, 0.35],
    nebulas: [nebula("dust", [-0.75, 0.42, -0.8], 0.62, 17, 0.8), nebula("gold", [0.75, 0.3, -0.7], 0.46, 4, 0.55), nebula("oxygen", [0.15, 0.75, -0.7], 0.42, 31, 0.5)],
    milkyWay: 0.42,
    isWeak,
    onChange: requestDraw,
  });
  stars.add(sky.root);
  const sun = { value: SUN };
  // A blue world without a name. Only its edge can be seen, and its light falls on the suit from below.
  const world = createGlobe("neptune", sun, { isSmall, onReady: requestDraw, sides: 192 });
  world.root.scale.setScalar(16);
  world.root.position.set(4, -20.4, -15);
  world.root.rotation.set(0.4, 0, -0.5);
  scene.add(world.root);

  const paints = createPaints();
  scene.environment = createMirror(renderer, SUN, new Color(0.14, 0.3, 0.62), isWeak);
  scene.environmentIntensity = 0.95;
  const lamp = new DirectionalLight("#ffeed9", 4.6);
  lamp.position.copy(SUN).multiplyScalar(12);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(isWeak ? 1024 : 2048);
  Object.assign(lamp.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 24 });
  lamp.shadow.normalBias = 0.012;
  lamp.shadow.bias = -0.0004;
  const back = new DirectionalLight("#6fb0ff", 2.6);
  back.position.set(5, -2, -5);
  scene.add(lamp, back);

  // ---- Alisina ----

  const person = createAstronaut(paints, { name: "Alisina", suit: "#e6eaf1", stripes: "#24406f", isOpen: true });
  person.setPose({ ...resting, head: [0, 0, 0], body: [0.03, 0, 0], shoulders: [[-0.3, 0.16, 0], [-0.26, 0.15, 0]], elbows: [-0.62, -0.7] });
  person.root.scale.setScalar(METRE);
  /** From the neck of the suit to the middle of the helmet, and from the feet. */
  const NECK = 0.162;
  /** The middle of the helmet is the middle of this world. */
  const HEAD = 1.02 + 0.6 + NECK;
  scene.add(person.root);
  const helmet = createHelmet(paints, SUN, METRE);
  helmet.root.position.y = NECK;
  person.joints.head.add(helmet.root);
  /** The head turns inside the helmet, like a real one. */
  let head: Group | null = null;
  createHead(paints)
    .then((made) => {
      if (isGone) return;
      head = made;
      head.position.y = NECK - 0.006;
      person.joints.head.add(head);
      requestDraw();
    })
    // Without the photo there is still an astronaut.
    .catch(() => {});

  // ---- The five things ----

  type Item = Thing & { name: ThingName; place: Vector3; call: ReturnType<typeof createFollower>; near: ReturnType<typeof createFollower> };
  const items: Item[] = [];
  const path = new CatmullRomCurve3([...Object.values(PLACES).map((place) => new Vector3(...place)).slice(0, 4), new Vector3(0, -1.9, -2.2), new Vector3(...PLACES.birth)], true, "centripetal");
  const orbit = new Line(
    new BufferGeometry().setFromPoints(path.getPoints(300)),
    new ShaderMaterial({
      vertexShader: "varying float deep; void main() { deep = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform float strength; varying float deep; void main() { gl_FragColor = vec4(vec3(0.36, 0.62, 1.0) * strength * mix(0.16, 0.42, smoothstep(-1.8, 1.6, deep)), 1.0); }",
      uniforms: { strength: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  scene.add(orbit);
  /** One after another, so that the page never has to wait. */
  async function bringThings() {
    for (const name of Object.keys(PLACES).sort((a) => (a === here ? -1 : 0)) as ThingName[]) {
      const thing = createThing(name, { sun, paints, isSmall, onReady: requestDraw });
      const place = new Vector3(...PLACES[name]);
      thing.root.position.copy(place);
      thing.root.scale.setScalar(SIZE);
      scene.add(thing.root);
      items.push({ ...thing, name, place, call: createFollower(0, 0.5), near: createFollower(isCalm ? 1 : 0, 1.1) });
      requestDraw();
      if (!isWeak) await new Promise((resolve) => setTimeout(resolve, 60));
      if (isGone) return;
    }
  }

  // ---- The camera ----

  const [x, y, z, turn, tilt, distance, asideX] = [0, 0, 0, 0, 0, 12, 0].map((start, i) => createFollower(start, i === 5 ? 1.3 : 1.1));
  const camerasOwn = [x, y, z, turn, tilt, distance, asideX];
  const lookX = createFollower(0, 0.9);
  const lookY = createFollower(0, 0.9);
  let dragged = { turn: 0, tilt: 0 };

  /** Sets where the camera should go. The followers take care of the way there. */
  function aim() {
    const isWide = width >= 1024;
    const shape = width / height;
    const place = here ? PLACES[here] : [0.05, 0.1, 0];
    [x.target, y.target, z.target] = place;
    if (here) {
      // We look away from Alisina, so that the thing has the sky for itself.
      turn.target = -Math.sign(place[0]) * 0.62 + dragged.turn;
      tilt.target = (here === "languages" ? -0.12 : 0.12) + dragged.tilt;
      distance.target = isWide ? 2.25 : Math.max(2, 1.95 / Math.min(1, shape));
    } else {
      turn.target = dragged.turn;
      tilt.target = 0.03 + dragged.tilt;
      distance.target = isWide ? Math.max(8.1, 13.3 / shape) : Math.max(7.6, 8.4 / shape);
    }
    asideX.target = isWide ? -0.185 : 0;
    if (isCalm) finish();
    requestDraw();
  }
  const all = () => [...camerasOwn, lookX, lookY, ...items.flatMap(({ call, near }) => [call, near])];
  const finish = () => all().forEach((one) => one.jump(one.target));

  let hasStarted = false;
  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(getRatio());
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    aim();
    if (hasStarted) return;
    hasStarted = true;
    finish();
    if (!isCalm) distance.jump(distance.target * 1.5);
    aim();
  }

  // ---- Drawing ----

  let pointedAt: ThingName | null = null;
  const seen = new Vector3();
  const toPixels = (place: Vector3) => {
    seen.copy(place).project(camera);
    return { left: ((seen.x + 1) / 2) * width, top: ((1 - seen.y) / 2) * height, far: camera.position.distanceTo(place) };
  };
  const pixelAt = (far: number) => height / (2 * Math.tan((VIEW * Math.PI) / 360) * far);

  function draw(time: number) {
    frame = 0;
    if (!width || !height || !isVisible || isGone) return;
    const passed = lastTime ? Math.min(LONGEST_FRAME, (time - lastTime) / 1000) : 0.016;
    lastTime = time;
    if (isCalm) {
      clock = 21;
      finish();
      sky.finish();
    } else {
      clock += passed;
      pace.keepUp();
      for (const one of all()) one.move(passed);
    }

    const angle = turn.value + (isCalm ? 0 : 0.035 * Math.sin(clock * 0.23));
    const flat = Math.cos(tilt.value) * distance.value;
    camera.position.set(x.value + Math.sin(angle) * flat, y.value + Math.sin(tilt.value) * distance.value, z.value + Math.cos(angle) * flat);
    camera.lookAt(x.value, y.value, z.value);
    camera.setViewOffset(width, height, asideX.value * width, 0, width, height);
    camera.updateMatrixWorld();

    // Without weight nobody is ever completely still.
    const breath = Math.sin(clock * 1.25);
    person.root.position.set(0, -HEAD * METRE - 0.12 + 0.045 * Math.sin(clock * 0.41), 0);
    person.root.rotation.set(0.012 * Math.sin(clock * 0.33), 0.05 + 0.03 * Math.sin(clock * 0.27), 0.012 * Math.sin(clock * 0.37));
    person.joints.body.scale.set(1 + 0.004 * breath, 1, 1 + 0.007 * breath);
    // The head follows the visitor, and the helmet follows the head, but less.
    const [nod, look] = [0.02 * Math.sin(clock * 0.53) + lookY.value * 0.1, lookX.value * 0.2 + 0.03 * Math.sin(clock * 0.31)];
    person.joints.head.rotation.set(nod * 0.3, LOOKS_ASIDE * 0.3 + look * 0.35, 0.012 * Math.sin(clock * 0.47));
    if (head) {
      head.rotation.set(nod * 0.7, LOOKS_ASIDE * 0.7 + look * 0.65, 0.02);
      helmet.follow(head);
    }
    for (const [side, which] of [[1, "left"], [-1, "right"]] as const) person.joints[`${which}Elbow`].rotation.x = -0.64 + 0.03 * Math.sin(clock * 0.5 + side);
    person.root.visible = !here || distance.value > 3;

    world.update(clock, clock * 0.006);
    orbit.material.uniforms.strength.value = here ? 0.35 : 1;
    const pixel = (height * getRatio()) / (2 * Math.tan((VIEW * Math.PI) / 360));
    for (const item of items) {
      const { root, name, place, call, near, update } = item;
      const isHere = here === name;
      near.target = 1;
      call.target = !here && pointedAt === name ? 1 : 0;
      root.scale.setScalar(SIZE * near.value * (1 + 0.1 * call.value));
      root.position.copy(place).setY(place.y + (isHere ? 0 : 0.03 * Math.sin(clock * 0.5 + place.x * 2)));
      update(clock, call.value, camera.position, pixel);
      const label = findLabel(name);
      if (!label) continue;
      const { left, top, far } = toPixels(place);
      label.style.transform = `translate(-50%, 0) translate(${left}px, ${top + SIZE * (name === "relay" ? 0.8 : 1.02) * pixelAt(far)}px)`;
      label.style.opacity = here || near.value < 0.6 ? "0" : "1";
      label.toggleAttribute("data-called", pointedAt === name);
    }

    sky.root.position.copy(camera.position);
    sky.update(clock, getRatio());
    film.start();
    renderer.clear();
    renderer.render(stars, camera);
    renderer.render(scene, camera);
    film.show(clock);
    if (!isCalm) requestDraw();
  }

  // ---- The visitor's hand ----

  let pressed: { x: number; y: number; turn: number; tilt: number; hasMoved: boolean } | null = null;
  const findItem = (event: PointerEvent) => {
    if (here) return null;
    const box = canvas.getBoundingClientRect();
    const [left, top] = [event.clientX - box.left, event.clientY - box.top];
    return items.find(({ place }) => {
      const at = toPixels(place);
      return Math.hypot(at.left - left, at.top - top) < Math.max(26, SIZE * 1.1 * pixelAt(at.far));
    }) ?? null;
  };
  function onDown(event: PointerEvent) {
    pressed = { x: event.clientX, y: event.clientY, ...dragged, hasMoved: false };
  }
  function onMove(event: PointerEvent) {
    if (pressed) {
      const [across, down] = [event.clientX - pressed.x, event.clientY - pressed.y];
      if (Math.hypot(across, down) > 7) pressed.hasMoved = true;
      if (pressed.hasMoved) {
        // The photo shows more of one cheek than of the other, so that is the side to walk around to.
        const [least, most, high] = here ? [-1.3, 1.3, 0.8] : [-0.22, 0.95, 0.3];
        dragged = { turn: Math.min(most, Math.max(least, pressed.turn - across * 0.004)), tilt: Math.min(high, Math.max(-high, pressed.tilt + down * 0.003)) };
        aim();
      }
      return;
    }
    if (event.pointerType !== "mouse") return;
    lookX.target = (event.clientX / window.innerWidth - 0.6) * 1.6;
    lookY.target = (event.clientY / window.innerHeight - 0.4) * 1.6;
    if (event.target === canvas) {
      pointedAt = findItem(event)?.name ?? null;
      canvas.style.cursor = pointedAt ? "pointer" : "grab";
    }
  }
  function onUp(event: PointerEvent) {
    if (pressed && !pressed.hasMoved && event.target === canvas) {
      const item = findItem(event);
      if (item) choose(item.name);
    }
    pressed = null;
  }
  const onCancel = () => (pressed = null);

  const resizing = new ResizeObserver(measure);
  const watching = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    lastTime = 0;
    requestDraw();
  });
  resizing.observe(canvas);
  watching.observe(canvas);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  measure();
  if (isWeak) await bringThings();
  else bringThings();

  return {
    /** Flies to a thing, or back to Alisina. */
    go(next: ThingName | null) {
      if (next === here) return;
      here = next;
      pointedAt = null;
      dragged = { turn: 0, tilt: 0 };
      aim();
    },
    /** Marks a thing while its link has the mouse or the focus. */
    pointAt(name: ThingName | null) {
      pointedAt = name;
      requestDraw();
    },
    stop() {
      isGone = true;
      cancelAnimationFrame(frame);
      resizing.disconnect();
      watching.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      for (const one of [stars, scene]) clear(one);
      for (const one of [sky, world, paints, film]) one.dispose();
      renderer.dispose();
    },
  };
}

function clear(root: Scene | Group) {
  root.traverse((thing) => {
    if (!(thing instanceof Mesh || thing instanceof Points || thing instanceof Line || thing instanceof Sprite)) return;
    thing.geometry.dispose();
    for (const material of [thing.material].flat() as Material[]) material.dispose();
  });
}

export type AboutView = Awaited<ReturnType<typeof showAbout>>;
