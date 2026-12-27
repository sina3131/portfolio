import { Color, DirectionalLight, Group, Mesh, type Object3D, PCFShadowMap, PerspectiveCamera, Points, Scene, Vector2, Vector3, Vector4, WebGLRenderer } from "three";
import type { Point } from "@/playground/landscape";
import type { Box } from "@/playground/stage";
import { createPaints } from "@/ship/paint";
import { createShip } from "@/ship/ship";
import { createSpecks } from "@/ship/effects";
import { createFollower } from "@/space/motion";
import { createPace } from "@/space/pace";
import { createFilm } from "@/universe/film";
import { createGlobe } from "@/universe/globe";
import { createMirror } from "@/universe/mirror";
import { hasNoGraphicsCard } from "@/universe/power";
import { createSky, nebula } from "@/universe/sky";
import { createStar, STAR_REACH } from "@/universe/star";
import { createBlackHole, REACH } from "./black-hole";
import { createGround } from "./ground";

/** What the playground tells for every frame. The times are in milliseconds. */
export type Moment = {
  clock: number;
  /** From the landscape (0) to the network (1). */
  progress: number;
  /** How far the landscape is turned, as an angle. */
  turn: number;
  /** How strongly the star shines, from 0 to 1. */
  shine: number;
  /** How far each wave has come, from 0 to 1. */
  waves: number[];
  /** Where the star is on the playground's own picture, in pixels. */
  sun: { x: number; y: number; radius: number; strength: number };
};

/** The three things in this sky that are doors to another part of the site. */
export type DoorName = "star" | "ship" | "earth";
export type DoorPlace = { name: DoorName; x: number; y: number; radius: number; strength: number };

/** The network lives in another part of the universe. The camera turns this far to get there. */
const NETWORK_TURN = -1.35;
const VIEW = 42;
const FAR = 40;
const TALL = Math.tan((VIEW * Math.PI) / 360);
/** How long the flight into a door takes, in seconds. */
export const DIVE_TIME = 1.15;
/** The moon goes around the Earth in 27.3 days. Here it is quicker. */
const MONTH = 44;

/**
 * The universe behind the front page. It has no clock of its own: the playground says when to draw,
 * so that both pictures always show the same moment.
 */
export function showCosmos(canvas: HTMLCanvasElement, askForFrame: () => void) {
  const isStill = hasNoGraphicsCard();
  const renderer = new WebGLRenderer({ canvas, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.autoClear = false;
  const film = createFilm(renderer, { glowing: 0.085, corners: 0.3 });
  const camera = new PerspectiveCamera(VIEW, 1, 0.1, 80);
  camera.rotation.order = "YXZ";
  /** What is far away, and what stands in front of it and has a real shape. */
  const [scene, front] = [new Scene(), new Scene()];
  const { getRatio, keepUp } = createPace(renderer);
  const ratioOf = () => (isStill ? 1 : getRatio());
  const isPhone = window.innerWidth < 768;
  /** A still picture is only drawn when something in it has changed. */
  let isStale = true;
  const refresh = () => {
    isStale = true;
    askForFrame();
  };

  const sky = createSky(renderer, {
    turn: [0.266, -0.301, 0.737],
    nebulas: [
      nebula("dust", [0.62, 0.42, -0.8], 0.42, 3, 0.55),
      nebula("hydrogen", [-0.75, -0.3, -0.75], 0.38, 21, 0.3),
      nebula("oxygen", [0.98, 0.12, 0.22], 0.62, 7, 0.75),
      nebula("gold", [0.75, -0.35, 0.62], 0.45, 11, 0.5),
    ],
    milkyWay: 0.62,
    isWeak: isStill,
    onChange: refresh,
  });
  scene.add(sky.root);

  const stage = { box: { value: new Vector4() }, screen: { value: new Vector2(1, 1) }, turn: { value: 0 } };
  const ground = createGround(stage);
  const star = createStar(renderer, stage.screen, { isSmall: isPhone || isStill });
  const hole = createBlackHole(renderer, sky);
  scene.add(ground.points, star.sheet, hole.sheet);

  // The Earth and the moon stand in the light of the star.
  const starWay = { value: new Vector3(-1, 0.2, 0.4).normalize() };
  const home = new Group();
  const settings = { isSmall: isPhone || isStill, onReady: refresh, sides: 96 };
  const [earth, moon] = [createGlobe("earth", starWay, settings), createGlobe("moon", starWay, { ...settings, isSmall: true })];
  earth.root.rotation.z = -0.41;
  moon.root.scale.setScalar(0.27);
  home.add(earth.root, moon.root);
  front.add(home);

  // The real ship of the mission. It is big, so it comes when everything else is already here.
  const harbour = new Group();
  const lamp = new DirectionalLight("#ffc98c", 7.5);
  const rim = new DirectionalLight("#7fb0ff", 1.1);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(1024);
  lamp.shadow.bias = -0.0006;
  front.add(harbour, lamp, lamp.target, rim, rim.target);
  const paints = createPaints();
  const specks = createSpecks(1);
  let mirror: ReturnType<typeof createMirror> | null = null;
  let ship: (ReturnType<typeof createShip> extends Generator<unknown, infer Made> ? Made : never) | null = null;
  let isGone = false;
  async function bringShip() {
    const steps = createShip(paints);
    let step = steps.next();
    for (; !step.done; step = steps.next()) {
      await new Promise((resolve) => setTimeout(resolve, 40));
      if (isGone) return;
    }
    mirror = createMirror(renderer, new Vector3(-0.8, 0.35, 0.5).normalize(), new Color(0.1, 0.16, 0.34), isStill);
    front.environment = mirror;
    front.environmentIntensity = 0.75;
    ship = step.value;
    ship.build(6, true);
    ship.root.traverse((thing) => (thing.renderOrder = Math.max(thing.renderOrder, 6)));
    harbour.add(ship.root);
    placeLamp();
    if (!isStill) await renderer.compileAsync(front, camera);
    if (!isGone) refresh();
  }

  const calls = { star: createFollower(0, 0.7), ship: createFollower(0, 0.7), earth: createFollower(0, 0.7) };
  const arrival = createFollower(0, 2.4);
  let dive: { into: DoorName; since: number } | null = null;
  let places: DoorPlace[] = [];
  let homeSize = 1;
  let shadowCount = 0;
  let lastDraw = 0;
  let width = 0;
  let height = 0;

  /** The direction from us to a place on the screen. */
  function wayTo(x: number, y: number, side: "landscape" | "network" = "landscape") {
    const way = new Vector3(((x / width) * 2 - 1) * TALL * (width / height), (1 - (y / height) * 2) * TALL, -1);
    return way.applyAxisAngle(new Vector3(0, 1, 0), side === "network" ? -NETWORK_TURN : 0);
  }
  /** Hangs something in the sky so that we see it at this place on the screen. "size" is how many pixels a length of 1 gets. */
  function hang(thing: Object3D, side: "landscape" | "network", x: number, y: number, size: number) {
    thing.scale.setScalar((size * 2 * TALL * FAR) / height);
    thing.position.copy(wayTo(x, y, side)).multiplyScalar(FAR);
  }

  /** Everything gets a place where the page has room for it. */
  function arrange({ left, top, width: boxWidth, height: boxHeight }: Box) {
    const isWide = left > 0;
    const size = isWide ? Math.min(width / 1440, height / 900) : Math.min(0.62, boxWidth / 700);
    const at = isWide
      ? { ship: [width * 0.895, height * 0.67], earth: [width * 0.925, height * 0.17] }
      : { ship: [boxWidth * 0.8, top + boxHeight * 0.8], earth: [boxWidth * 0.86, top + boxHeight * 0.17] };
    const [shipSize, earthSize] = isWide ? [23 * size, 44 * size] : [16.5 * size, 40 * size];
    hang(harbour, "landscape", at.ship[0], at.ship[1], shipSize);
    hang(home, "landscape", at.earth[0], at.earth[1], earthSize);
    homeSize = home.scale.x;
    places = [
      { name: "ship", x: at.ship[0], y: at.ship[1], radius: shipSize * 5, strength: 1 },
      { name: "earth", x: at.earth[0], y: at.earth[1], radius: earthSize, strength: 1 },
    ];
    const holeSize = isWide ? 12 * size : 9;
    hang(hole.sheet, "network", isWide ? width * 0.415 : boxWidth * 0.84, isWide ? height * 0.13 : top + 24, holeSize * REACH);
    hole.sheet.lookAt(0, 0, 0);
    hole.sheet.rotateZ(-0.28);
    placeLamp();
  }

  /** The star is a picture without depth, so its light on the ship comes from lamps that stand in the same direction. */
  function placeLamp() {
    const from = new Vector3(star.place.x - width * 0.9, height * 0.67 - star.place.y, 0).normalize();
    starWay.value.copy(from).setZ(0.55).normalize();
    lamp.target.position.copy(harbour.position);
    lamp.position.copy(harbour.position).addScaledVector(starWay.value, 14);
    rim.target.position.copy(harbour.position);
    rim.position.copy(harbour.position).add(new Vector3(6, -3, -5));
    const reach = harbour.scale.x * 8.5;
    Object.assign(lamp.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: 30 });
    lamp.shadow.camera.updateProjectionMatrix();
    lamp.shadow.normalBias = 0.02 * harbour.scale.x;
    shadowCount = 0;
  }

  return {
    isStill,
    /** "box" is where the playground's own picture is on this canvas. */
    fit(box: Box) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(ratioOf());
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      stage.box.value.set(box.left, box.top, box.width, box.height);
      stage.screen.value.set(width, height);
      arrange(box);
      isStale = true;
    },
    shapeGround(hills: number, lowest: Point) {
      ground.shape(hills, lowest);
      isStale = true;
    },
    bringShip,
    /** True while something in it moves by itself, also when the visitor has pressed pause. */
    isMoving: () => !isStill && (dive !== null || !star.isReady() || !sky.isReady() || !earth.isReady() || Object.values(calls).some(({ value, target }) => Math.abs(value - target) > 0.01)),
    /** The star throws out gas. "angle" says on which side. */
    erupt: star.erupt,
    /** The visitor points at one of the doors, or at none. */
    callFor(name: DoorName | null) {
      for (const [one, call] of Object.entries(calls)) call.target = one === name ? 1 : 0;
    },
    /** Flies into one of the doors. */
    diveInto(name: DoorName) {
      dive ??= { into: name, since: performance.now() };
      askForFrame();
    },
    /** Where the doors are, on this canvas. */
    getPlaces: () => places,
    draw({ clock, progress, turn, shine, waves, sun: own }: Moment) {
      if (!width || !height || isGone || (isStill && !isStale)) return;
      isStale = false;
      if (!isStill) keepUp();
      const time = isStill ? 24 + progress : clock / 1000;
      const passed = Math.min(0.1, (performance.now() - lastDraw) / 1000);
      lastDraw = performance.now();
      const ratio = ratioOf();
      for (const call of Object.values(calls)) call.move(passed);
      if (isStill) {
        sky.finish();
        star.finish();
      }

      const flown = progress * progress * (3 - 2 * progress);
      // The sky follows a little when the visitor turns the landscape. That makes it feel far away.
      // On a phone a small turn is already a big part of the screen.
      const aside = 0.05 * Math.min(1, camera.aspect) * Math.sin(turn - 2.2) * (1 - flown) + 0.008 * Math.sin(time * 0.21);
      camera.rotation.set(0.006 * Math.sin(time * 0.17), -NETWORK_TURN * flown - aside, 0.12 * Math.sin(flown * Math.PI));
      // On the way there everything rushes past.
      camera.fov = VIEW + 26 * Math.sin(flown * Math.PI);

      // The flight into a door: slow at first, and then faster and faster.
      let near = 0;
      if (dive) {
        const share = Math.min(1, (performance.now() - dive.since) / 1000 / DIVE_TIME);
        near = share * share * share;
        const door = dive.into === "ship" ? harbour : home;
        if (dive.into !== "star") {
          const [yaw, pitch] = [Math.atan2(-door.position.x, -door.position.z), Math.atan2(door.position.y, Math.hypot(door.position.x, door.position.z))];
          const turned = 1 - (1 - share) ** 3;
          camera.rotation.y += (yaw - camera.rotation.y) * turned;
          camera.rotation.x += (pitch - camera.rotation.x) * turned;
          camera.fov = VIEW * (1 - 0.9 * near);
        }
      }
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      sky.update(time, ratio);
      stage.turn.value = turn;
      const here = Math.max(0, 1 - progress * 5);
      ground.points.visible = here > 0;
      ground.uniforms.time.value = time;
      ground.uniforms.ratio.value = ratio;
      ground.uniforms.shine.value = shine;
      ground.uniforms.strength.value = here * (1 - near);
      ground.uniforms.waves.value.set(waves[0] ?? -1, waves[1] ?? -1, waves[2] ?? -1);

      const [sunX, sunY] = [stage.box.value.x + own.x, stage.box.value.y + own.y];
      const inTheStar = dive?.into === "star" ? near : 0;
      const radius = own.radius * (1 + 0.035 * calls.star.value + 16 * inTheStar);
      star.place.set(sunX + (width / 2 - sunX) * inTheStar, sunY + (height / 2 - sunY) * inTheStar, radius * STAR_REACH);
      star.uniforms.call.value = calls.star.value;
      star.update(time, shine, own.strength * (dive && dive.into !== "star" ? 1 - near : 1));

      const isHere = progress < 1;
      home.visible = harbour.visible = isHere;
      if (isHere) {
        const month = (time / MONTH) * Math.PI * 2 + 2.4;
        moon.root.position.set(Math.cos(month) * 2.1, Math.sin(month) * 0.42, Math.sin(month) * 1.9);
        home.scale.setScalar(homeSize * (1 + 0.1 * calls.earth.value));
        earth.update(time, -1.35 + time * 0.04);
        moon.update(time, -month - Math.PI / 2);
        home.visible = earth.isReady();
        if (ship) {
          arrival.target = 1;
          if (isStill) arrival.jump(1);
          else arrival.move(passed);
          // It comes in from the right, and then it only drifts.
          const late = 1 - arrival.value;
          ship.root.position.set(late * 26 + 0.12 * Math.sin(time * 0.31), 0.2 * Math.sin(time * 0.43) - late * 5, late * 4);
          ship.root.rotation.set(0.06 * Math.sin(time * 0.37), Math.PI + 0.62 + 0.05 * Math.sin(time * 0.23), 0.13 + 0.02 * Math.sin(time * 0.29), "YXZ");
          const pixel = (height * ratio) / (2 * TALL);
          ship.update(time, passed, { pixel, isOpen: false, power: 0.36 + 0.64 * Math.max(late, calls.ship.value), point: null, specks, isCalm: isStill });
          renderer.shadowMap.needsUpdate = shadowCount++ % 4 === 0;
        }
      }
      hole.sheet.visible = progress > 0;
      hole.update(time);
      hole.sheet.material.uniforms.strength.value = flown;

      film.start();
      renderer.clear();
      renderer.render(scene, camera);
      renderer.render(front, camera);
      film.show(time);
    },
    stop() {
      isGone = true;
      for (const one of [scene, front]) {
        one.traverse((thing) => {
          if (!(thing instanceof Points || thing instanceof Mesh)) return;
          thing.geometry.dispose();
          for (const material of [thing.material].flat()) material.dispose();
        });
      }
      for (const thing of [sky, star, hole, earth, moon, paints, film]) thing.dispose();
      mirror?.dispose();
      renderer.dispose();
    },
  };
}

export type Cosmos = ReturnType<typeof showCosmos>;
