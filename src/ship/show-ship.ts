import { ACESFilmicToneMapping, BackSide, Color, DirectionalLight, FrontSide, Group, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, Sphere, SphereGeometry, Vector2, Vector3, WebGLRenderer } from "three";
import type { PlaceName } from "@/content/stage";
import { createFollower, nearestTurn } from "@/space/motion";
import { createPace } from "@/space/pace";
import { createGalaxy } from "@/space/sky";
import { createClouds, createStarPainter, createStars, FAR } from "@/space/stars";
import { createCrew } from "./crew";
import { createSpecks } from "./effects";
import { listen, type News } from "./news";
import { createPaints } from "./paint";
import { createEarth, createMars } from "./planets";
import { createRobot } from "./robot";
import { createShip } from "./ship";
import { createTraffic } from "./traffic";
import { getView, LAST_STEP, type View } from "./views";
import { createYard } from "./yard";

/** A slow device skips pictures, so that everything still moves at the right speed. */
const LONGEST_FRAME = 0.1;
/** The planets hang in a world of their own, this far away. */
const FAR_AWAY = 400;
const OPENING = 35;
const SUN = new Vector3(9, 8, 7).normalize();
/** The longitude of Sweden, and the side of Mars with the big canyon. */
const LONGITUDE = { earth: 18, mars: -68 };
/** Where the middle of the picture is on a wide screen: beside the text. */
const ASIDE = 0.19;
const LOOK_AROUND = 0.0058;

/** Makes something the first time that somebody needs it. */
function once<Thing>(make: () => Thing) {
  let thing: Thing | null = null;
  const get = () => (thing ??= make());
  return Object.assign(get, { peek: () => thing, put: (made: Thing) => (thing = made) });
}

/** Lets the page breathe, so that a click never has to wait for the 3D. */
const rest = () => new Promise<void>((resolve) => setTimeout(resolve));

/** Does all steps of a long work at once. */
function finish<Thing>(steps: Generator<unknown, Thing>) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** What shiny metal mirrors: the dark, the sun, and the light from the planet below. */
function createMirror(renderer: WebGLRenderer, planet: Color, isWeak: boolean) {
  const room = new Scene();
  const add = (radius: number, colour: Color, at: Vector3, isInside = false) => {
    const ball = new Mesh(new SphereGeometry(radius, 32, 16), new MeshBasicMaterial({ color: colour, side: isInside ? BackSide : FrontSide }));
    ball.position.copy(at);
    room.add(ball);
  };
  add(20, new Color("#0c1614"), new Vector3(), true);
  add(4, new Color(30, 28, 24), SUN.clone().multiplyScalar(17));
  add(14, planet, new Vector3(0, -22, 0));
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, isWeak ? 0 : 0.02, 0.1, 100, { size: isWeak ? 64 : 256 });
  maker.dispose();
  room.traverse((thing) => {
    if (!(thing instanceof Mesh)) return;
    thing.geometry.dispose();
    thing.material.dispose();
  });
  return texture;
}

/** Some computers have no graphics card for the browser, and calculate every pixel the slow way. */
function hasNoGraphicsCard() {
  const gl = document.createElement("canvas").getContext("webgl2");
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  const name = String(info && gl!.getParameter(info.UNMASKED_RENDERER_WEBGL));
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(name);
}
/** For how many seconds the picture may be this slow before it stands still. */
const PATIENCE = 4;
const TOO_SLOW = 0.17;

type Settings = { pathname: string; land: string };

/** The 3D world behind the mission, the robot and the questions. */
export async function showShip(canvas: HTMLCanvasElement, settings: Settings) {
  const isWeak = hasNoGraphicsCard();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  renderer.setClearColor(new Color("#07140e"));
  const pace = createPace(renderer);
  /** Nobody enjoys a film with three pictures in a second. Then a still picture is better. */
  let isTooSlow = isWeak;
  let slowTime = 0;
  const stillness = matchMedia("(prefers-reduced-motion: reduce)");

  // Three worlds, from the back to the front: the stars, the planets, and the ship.
  const [starWorld, planetWorld, world] = [new Scene(), new Scene(), new Scene()];
  const camera = new PerspectiveCamera(OPENING, 1, 0.1, 300);
  const farCamera = new PerspectiveCamera(OPENING, 1, 1, 1000);

  const { uniforms: starLight, toPoints } = createStarPainter();
  const clouds = createClouds(renderer, starLight.strength, isWeak);
  starWorld.add(clouds.dome, toPoints(createStars(), -8));
  // The galaxies have their own light, because a small picture packs their stars together.
  const { uniforms: galaxyLight, toPoints: toGalaxy } = createStarPainter();
  const galaxies = [
    { size: 5.4, arms: 2, tint: "#a9cbff", at: [-0.85, 0.42, -0.5], lean: [1.0, 0, 0.5] },
    { size: 3.4, arms: 4, tint: "#ffc7a8", at: [0.7, 0.16, -0.75], lean: [0.6, 0, -0.7] },
  ].map(({ size, arms, tint, at, lean }) => {
    const galaxy = toGalaxy(createGalaxy(size, arms, tint), -7);
    const stand = new Group();
    stand.position.set(at[0], at[1], at[2]).normalize().multiplyScalar(FAR);
    stand.rotation.set(lean[0], lean[1], lean[2]);
    stand.add(galaxy);
    starWorld.add(stand);
    return galaxy;
  });

  const isPhone = window.innerWidth < 768;
  const sun = new DirectionalLight("#fff3e0", 3.1);
  sun.position.copy(SUN).multiplyScalar(16);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isPhone || isWeak ? 1024 : 2048);
  sun.shadow.bias = -0.0005;
  world.add(sun, sun.target);

  const mapWidth = isPhone || isWeak ? 1024 : 2048;
  const mirrors = {
    earth: once(() => createMirror(renderer, new Color(0.25, 0.6, 1.1), isWeak)),
    mars: once(() => createMirror(renderer, new Color(1.0, 0.45, 0.2), isWeak)),
  };
  const earth = once(() => {
    const made = createEarth(renderer, settings.land, mapWidth, () => requestDraw());
    made.sun.copy(SUN);
    planetWorld.add(made.root);
    return made;
  });
  const mars = once(() => {
    const made = createMars(renderer, mapWidth);
    made.sun.copy(SUN);
    planetWorld.add(made.root);
    return made;
  });
  const planets = { earth, mars };

  // The hull can turn into glass. The dock, the rockets and the crew can't, so they have paints of their own.
  const paints = createPaints();
  const specks = createSpecks(700);
  const otherPaints = createPaints();
  const crew = createCrew(otherPaints, specks);
  world.add(specks.points, crew.root);
  const addToWorld = <Thing extends { root: Group }>(thing: Thing) => {
    world.add(thing.root);
    return thing;
  };
  const ship = once(() => addToWorld(finish(createShip(paints))));
  const yard = once(() => addToWorld(createYard(otherPaints)));
  const traffic = once(() => addToWorld(createTraffic(otherPaints)));
  const robot = once(() => addToWorld(createRobot(paints)));

  let here = settings.pathname;
  let view = getView(here);
  /** The steps that the visitor has solved. */
  const solved = new Set<number>();
  let route: PlaceName | null = null;
  let work: Extract<News, { kind: "work" }>["parts"] = [];
  let isRepaired = false;
  let point: number | null = null;
  let happyUntil = -9;

  const look = {
    x: createFollower(0, 1.5),
    y: createFollower(0, 1.5),
    z: createFollower(0, 1.5),
    turn: createFollower(0, 1.7),
    tilt: createFollower(0, 1.7),
    far: createFollower(20, 1.7),
  };
  /** What the visitor has turned by hand. */
  const hand = { turn: createFollower(0, 0.35), tilt: createFollower(0, 0.35) };
  const hang = { x: createFollower(0.5, 1.8), y: createFollower(0.5, 1.8), wide: createFollower(1, 2) };
  const cut = createFollower(9, 1.6);
  const power = createFollower(0, 1.1);
  /** 0 at the dock, 1 far away from it. */
  const leaving = createFollower(0, 5);
  const followers = [...Object.values(look), ...Object.values(hand), ...Object.values(hang), cut, power, leaving];

  let [width, height] = [1, 1];
  let frame = 0;
  let lastTime = 0;
  let time = 0;
  let pictures = 0;
  let isVisible = true;
  let isStopped = false;
  /** Something has changed since the last picture. */
  let isStale = true;
  const pointer = new Vector2(0, 0);
  const planetWay = new Vector3(0, 0, -1);
  let pressed: { x: number; y: number; turn: number; tilt: number; hasMoved: boolean } | null = null;

  const isCalm = () => stillness.matches || isTooSlow;
  const hasShip = () => view.step > 0;
  const isWide = () => width >= 1024;
  const requestDraw = () => {
    if (!isStopped && isVisible && !frame) frame = requestAnimationFrame(draw);
  };

  function aim(isQuick: boolean) {
    const { at, turn, tilt, far } = view.look;
    [look.x.target, look.y.target, look.z.target] = at;
    look.turn.target = nearestTurn(turn, look.turn.value);
    look.tilt.target = tilt;
    // A narrow screen sees less from the side, so the camera takes some steps back.
    const room = (width / height) * (isWide() ? 0.6 : 1);
    look.far.target = far * Math.max(1, 1.02 / room);
    hand.turn.target = hand.tilt.target = 0;
    [hang.x.target, hang.y.target, hang.wide.target] = [view.planet.x, view.planet.y, view.planet.wide];
    cut.target = view.isOpen ? (view.cut ?? 9) : 9;
    if (hasShip()) {
      // Whoever looks under the hull has seen the answer, so the part is there.
      if (view.isOpen) solved.add(view.step);
      ship().build(solved.has(view.step) ? view.step : view.step - 1, isQuick);
    }
    for (const which of ["earth", "mars"] as const) {
      const planet = which === view.planet.which ? planets[which]() : planets[which].peek();
      if (planet) planet.root.userData.isWanted = which === view.planet.which;
    }
    world.environment = mirrors[view.planet.which]();
    world.environmentIntensity = 1;
    crew.show(view, isQuick);
    if (isQuick) for (const one of followers) one.jump(one.target);
  }

  function findPower() {
    const isLaunched = view.step === 5 && solved.has(5) && ship().isWhole() && !crew.isOutside();
    if (view.step > LAST_STEP) return 0.85;
    if (view.isOpen) return view.step === 5 && isRepaired ? 0.55 : 0;
    return isLaunched ? 1 : 0;
  }

  function measure() {
    [width, height] = [Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight)];
    renderer.setPixelRatio(isWeak ? 1 : pace.getRatio());
    renderer.setSize(width, height, false);
    for (const one of [camera, farCamera]) {
      one.aspect = width / height;
      one.clearViewOffset();
      if (isWide()) one.setViewOffset(width, height, -ASIDE * width, 0, width, height);
      one.updateProjectionMatrix();
    }
  }

  function placeCamera() {
    // The planet hangs at its place on the screen, as long as nobody turns the picture by hand.
    const [turn, tilt] = [look.turn.value + (isCalm() ? 0 : 0.035 * Math.sin(time * 0.21)), look.tilt.value + (isCalm() ? 0 : 0.015 * Math.sin(time * 0.17))];
    const stand = (one: PerspectiveCamera, around: number, up: number) => {
      const { x, y, z, far } = look;
      one.position.set(Math.sin(around) * Math.cos(up), Math.sin(up), Math.cos(around) * Math.cos(up)).multiplyScalar(far.value);
      one.position.add(new Vector3(x.value, y.value, z.value));
      one.lookAt(x.value, y.value, z.value);
    };
    stand(farCamera, look.turn.value, look.tilt.value);
    farCamera.position.set(0, 0, 0);
    farCamera.updateMatrixWorld();
    planetWay.set(hang.x.value * 2 - 1, 1 - hang.y.value * 2, 0.5).unproject(farCamera).normalize();
    stand(camera, turn + hand.turn.value, Math.min(1.35, Math.max(-1.35, tilt + hand.tilt.value)));
    farCamera.quaternion.copy(camera.quaternion);
    // The push of the engines shakes the picture, for as long as the ship is close to the dock.
    const shake = isCalm() ? 0 : power.value * (1 - leaving.value) * 0.035;
    camera.position.x += shake * Math.sin(time * 47);
    camera.position.y += shake * Math.sin(time * 61 + 1);
  }

  function placePlanets() {
    for (const which of ["earth", "mars"] as const) {
      const planet = planets[which].peek();
      if (!planet) continue;
      planet.paint();
      planet.root.visible = planet.isReady() && planet.root.userData.isWanted;
      if (!planet.root.visible) continue;
      // When the ship leaves, the Earth gets smaller behind it.
      const wide = hang.wide.value * (which === "earth" ? 1 - 0.55 * leaving.value * (view.step === 5 ? 1 : 0) : 1);
      planet.root.position.copy(planetWay).multiplyScalar(FAR_AWAY);
      planet.root.scale.setScalar(FAR_AWAY * Math.sin((wide * Math.PI) / 360));
      const seenFrom = (Math.atan2(-planetWay.x, -planetWay.z) * 180) / Math.PI;
      planet.turnTo(LONGITUDE[which] - seenFrom);
    }
    earth.peek()?.update(time);
  }

  let preparing = 0;
  /** Mars takes a while to paint. It starts one step early and leaves long breaks, so that the arrival is quick. */
  function prepareMars() {
    preparing = 0;
    if (isStopped || view.step !== LAST_STEP - 1 || mars().isReady()) return;
    mars().paint();
    mars().root.visible = false;
    preparing = window.setTimeout(prepareMars, 200);
  }

  /** The light needs sharp shadows where we look, so they cover only that. */
  function placeShadow() {
    const size = hasShip() ? (view.isOpen ? 7 : 8.5) : 1.8;
    const box = sun.shadow.camera;
    if (box.right !== size) {
      Object.assign(box, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: 34 });
      box.updateProjectionMatrix();
      sun.shadow.normalBias = 0.0025 * size;
    }
    sun.target.position.set(hasShip() ? 0 : look.x.value, 0, 0);
    sun.position.copy(SUN).multiplyScalar(16).add(sun.target.position);
  }

  function draw(now: number) {
    frame = 0;
    const calm = isCalm();
    const hanging = planets[view.planet.which]();
    if (calm && !hanging.isReady()) {
      // A still picture has time. The planet is painted first, and everything else is drawn after that.
      hanging.paint();
      // The map of the land asks for the next picture itself, when it arrives.
      if (view.planet.which === "mars" || earth().isLoaded()) requestDraw();
      isStale = true;
      return;
    }
    // Nothing moves in a still picture, so the same one is never drawn twice.
    if (calm && !isStale) return;
    isStale = false;
    const passed = calm ? 0 : lastTime ? Math.min(LONGEST_FRAME, (now - lastTime) / 1000) : 0.016;
    if (!calm && lastTime && pictures > 20) {
      const gap = (now - lastTime) / 1000;
      slowTime = gap > TOO_SLOW && gap < 1.5 ? slowTime + gap : Math.max(0, slowTime - gap * 2);
      if (slowTime > PATIENCE) isTooSlow = true;
    }
    lastTime = now;
    // A still picture shows a good moment.
    time = calm ? 6.6 : time + passed;
    if (!calm) pace.keepUp();

    if (view.step === 5 && !view.isOpen && solved.has(5)) crew.goInside();
    const isAtDock = view.place === "yard" && !(view.step === 5 && power.value > 0.4 && !view.isOpen);
    leaving.target = isAtDock ? 0 : 1;
    if (hasShip()) power.target = findPower();
    for (const one of followers) {
      if (calm) one.jump(one.target);
      else one.move(passed);
    }
    placeCamera();
    // How many pixels a length of 1 is, at a distance of 1.
    const pixel = (height * renderer.getPixelRatio()) / (2 * Math.tan((OPENING * Math.PI) / 360));

    if (view.place === "robot") paints.cut.value.set(0, 1, 0, view.isOpen ? 5 : -99);
    else paints.cut.value.set(1, 0, 0, -cut.value);
    const isOpen = view.isOpen || cut.value < 8;

    if (hasShip()) {
      const it = ship();
      it.root.visible = true;
      it.update(time, passed, { pixel, isOpen, power: power.value, point, specks, isCalm: calm });
      const fly = traffic();
      fly.root.visible = true;
      fly.update(time, passed, {
        pixel,
        hasRocket: view.place === "yard" && !view.isOpen && view.step < 5,
        hasLander: view.step === LAST_STEP,
        place: view.step === 3 && view.isOpen ? (route ?? "Earth") : null,
        planet: planetWay,
        isCalm: calm,
      });
      if (view.place === "yard" || yard.peek()) {
        const dock = yard();
        dock.root.visible = leaving.value < 0.97;
        dock.root.position.x = -(leaving.value ** 2) * 90;
        const isWorking = dock.root.visible && dock.update(time);
        if (isWorking && !calm && leaving.value < 0.02) {
          const at = dock.tip.getWorldPosition(new Vector3());
          for (let i = 0; i < 2; i++) specks.add(at, new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.4), { life: 0.6, size: 0.05, tint: "#ffd58a" });
        }
      }
    } else for (const one of [ship, traffic, yard]) if (one.peek()) one.peek()!.root.visible = false;

    if (view.place === "robot") {
      const it = robot();
      it.root.visible = true;
      it.root.position.y = calm ? 0 : 0.05 * Math.sin(time * 1.2);
      it.showWork(work);
      it.update(time, { x: pointer.x, y: pointer.y }, time < happyUntil, view.isOpen ? 1 : 0);
    } else if (robot.peek()) robot.peek()!.root.visible = false;

    const wereOutside = crew.isOutside();
    crew.update(time, passed, pointer, look.turn.value + hand.turn.value, calm);
    // In a still picture, the engines start in the next one.
    if (calm && wereOutside && !crew.isOutside()) {
      isStale = true;
      requestDraw();
    }
    specks.update(passed, pixel);
    placePlanets();
    placeShadow();

    starLight.time.value = time;
    starLight.ratio.value = renderer.getPixelRatio();
    galaxyLight.time.value = time;
    galaxyLight.ratio.value = renderer.getPixelRatio() * Math.min(1, height / 900);
    galaxyLight.strength.value = Math.min(0.75, Math.max(0.16, (height * renderer.getPixelRatio()) / 1700));
    galaxies.forEach((galaxy, i) => (galaxy.rotation.y = time * (i % 2 ? -0.02 : 0.025)));
    renderer.shadowMap.needsUpdate = pictures++ % 3 === 0 || calm;
    renderer.clear();
    renderer.render(starWorld, farCamera);
    renderer.render(planetWorld, farCamera);
    renderer.clearDepth();
    renderer.render(world, camera);

    const isPainted = hanging.isReady();
    canvas.dataset.painted = String(isPainted);
    if (isPainted && view.step === LAST_STEP - 1 && !preparing && !mars.peek()?.isReady()) preparing = window.setTimeout(prepareMars, 200);
    if (!calm) requestDraw();
  }

  function hear(news: News) {
    isStale = true;
    if (news.kind === "choice") {
      crew.react(news.isRight ? "yes" : "no");
      if (news.isRight && hasShip()) {
        solved.add(view.step);
        ship().build(view.step, isCalm());
        if (view.step === LAST_STEP) traffic().startLanding(time);
      }
    }
    if (news.kind === "place") route = news.name;
    if (news.kind === "search") traffic().startSearch(time);
    if (news.kind === "repair") {
      if (news.isReady && !isRepaired) crew.react("yes");
      isRepaired = news.isReady;
    }
    if (news.kind === "work") work = news.parts;
    if (news.kind === "point") point = news.step;
    if (news.kind === "question") {
      crew.react("yes");
      happyUntil = time + 3;
    }
    requestDraw();
  }

  const ray = new Raycaster();
  /** The member of the crew under the pointer. */
  function findMember() {
    ray.setFromCamera(pointer, camera);
    return crew.getPlaces().find(({ at, radius }) => ray.ray.intersectsSphere(new Sphere(at, radius)));
  }
  function movePointer(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - box.left) / width) * 2 - 1, 1 - ((event.clientY - box.top) / height) * 2);
  }
  function onDown(event: PointerEvent) {
    movePointer(event);
    pressed = { x: event.clientX, y: event.clientY, turn: hand.turn.target, tilt: hand.tilt.target, hasMoved: false };
  }
  function onMove(event: PointerEvent) {
    if (event.pointerType === "mouse" || pressed) movePointer(event);
    if (pressed) {
      const [across, down] = [event.clientX - pressed.x, event.clientY - pressed.y];
      if (Math.hypot(across, down) > 6) pressed.hasMoved = true;
      if (pressed.hasMoved) {
        hand.turn.target = pressed.turn - across * LOOK_AROUND;
        // A finger that goes up or down scrolls the page.
        if (event.pointerType === "mouse") hand.tilt.target = Math.min(1.1, Math.max(-1.1, pressed.tilt + down * LOOK_AROUND * 0.7));
      }
    } else if (event.target === canvas) canvas.style.cursor = findMember() || view.place === "robot" ? "pointer" : "grab";
    if (isCalm() && !isWeak) {
      isStale = true;
      requestDraw();
    }
  }
  function onUp(event: PointerEvent) {
    if (pressed && !pressed.hasMoved && event.target === canvas) {
      findMember()?.wave();
      if (view.place === "robot") happyUntil = time + 2.5;
      isStale = true;
      requestDraw();
    }
    pressed = null;
  }
  const onCancel = () => (pressed = null);

  const resizing = new ResizeObserver(() => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    measure();
    isStale = true;
    const [turn, tilt] = [hand.turn.target, hand.tilt.target];
    const far = view.look.far * Math.max(1, 1.02 / ((width / height) * (isWide() ? 0.6 : 1)));
    look.far.jump(far);
    [hand.turn.target, hand.tilt.target] = [turn, tilt];
    requestDraw();
  });
  const watching = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    lastTime = 0;
    requestDraw();
  });
  const onStillness = () => {
    isStale = true;
    lastTime = 0;
    requestDraw();
  };

  measure();
  if (hasShip()) {
    const steps = createShip(paints);
    let step = steps.next();
    for (; !step.done; step = steps.next()) await rest();
    ship.put(addToWorld(step.value));
    yard();
    await rest();
    traffic();
    await rest();
  } else if (view.place === "robot") robot();
  aim(true);
  await rest();
  if (renderer.extensions.has("KHR_parallel_shader_compile")) {
    // This graphics card can prepare its programs while the page goes on. Nobody waits longer than this for it.
    const patience = new Promise((resolve) => setTimeout(resolve, 3000));
    await Promise.race([patience, Promise.all([renderer.compileAsync(world, camera), renderer.compileAsync(starWorld, farCamera)])]);
  }
  const stopListening = listen(hear);
  resizing.observe(canvas);
  watching.observe(canvas);
  stillness.addEventListener("change", onStillness);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  requestDraw();

  return {
    /** Flies to what belongs to this address. */
    go(pathname: string) {
      if (pathname === here) return;
      here = pathname;
      const next: View = getView(pathname);
      const isNewWorld = next.place !== view.place && !(hasShip() && next.step > 0);
      const isArrival = next.place === "mars" && view.place !== "mars";
      view = next;
      isStale = true;
      if (view.step === LAST_STEP && !solved.has(LAST_STEP)) traffic.peek()?.bringLanderBack();
      // Nobody can fly from the dock to Mars in two seconds, so that is a cut, like in a film.
      aim(isCalm() || isNewWorld);
      if (isArrival) leaving.jump(1);
      point = null;
      requestDraw();
    },
    stop() {
      isStopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(preparing);
      stopListening();
      resizing.disconnect();
      watching.disconnect();
      stillness.removeEventListener("change", onStillness);
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      for (const scene of [starWorld, planetWorld, world]) {
        scene.traverse((thing) => {
          const { geometry, material } = thing as Partial<Mesh>;
          geometry?.dispose();
          for (const one of [material].flat()) one?.dispose();
        });
      }
      for (const one of [paints, otherPaints, crew, clouds]) one.dispose();
      earth.peek()?.dispose();
      mars.peek()?.dispose();
      for (const mirror of Object.values(mirrors)) mirror.peek()?.dispose();
      renderer.dispose();
    },
  };
}
export type ShipWorld = Awaited<ReturnType<typeof showShip>>;
