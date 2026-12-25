import { Color, Mesh, type Object3D, PerspectiveCamera, Points, Scene, Vector2, Vector3, Vector4, WebGLRenderer } from "three";
import type { Point } from "@/playground/landscape";
import type { Box } from "@/playground/stage";
import { createClouds, createStarPainter, createStars } from "@/space/stars";
import { createMoon } from "@/space/moon";
import { createBlackHole, REACH } from "./black-hole";
import { createComet } from "./comet";
import { createDoubleStar } from "./double-star";
import { createEarth } from "./earth";
import { createEruptions } from "./eruptions";
import { createExplodedStar } from "./exploded-star";
import { createGround } from "./ground";
import { createPulsar } from "./pulsar";
import { createRocks } from "./rocks";
import { createSun, SUN_REACH } from "./sun";

/** What the playground tells for every frame. The times are in milliseconds. */
export type Moment = {
  clock: number;
  /** From the landscape (0) to the network (1). */
  progress: number;
  /** How far the landscape is turned, as an angle. */
  turn: number;
  /** How strongly the sun shines, from 0 to 1. */
  shine: number;
  /** How far each wave has come, from 0 to 1. */
  waves: number[];
  /** Where the sun is on the playground's own picture, in pixels. */
  sun: { x: number; y: number; radius: number; strength: number };
};

/** The network lives in another part of the universe. The camera turns this far to get there. */
const NETWORK_TURN = -1.35;
const VIEW = 42;
const FAR = 40;
/** How sharp the picture can be. A slow device goes down step by step. */
const RATIOS = [1.5, 1, 0.7, 0.5];

/**
 * The universe behind the front page. It has no clock of its own: the playground says when to draw,
 * so that both pictures always show the same moment.
 */
export function showCosmos(canvas: HTMLCanvasElement, colours: { ground: string; hot: string }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(new Color(colours.ground));
  const camera = new PerspectiveCamera(VIEW, 1, 0.1, 80);
  camera.rotation.order = "YXZ";
  const scene = new Scene();

  const { uniforms: sky, toPoints } = createStarPainter();
  const clouds = createClouds(renderer, sky.strength);
  scene.add(clouds.dome, toPoints(createStars(), -8));

  const stage = { box: { value: new Vector4() }, screen: { value: new Vector2(1, 1) }, turn: { value: 0 } };
  const ground = createGround(stage, colours.hot);
  const rocks = createRocks(stage, colours.ground);
  const hole = createBlackHole(renderer, clouds.picture.texture, colours.ground);
  const pulsar = createPulsar();
  const comet = createComet();
  const explodedStar = createExplodedStar(renderer);
  const doubleStar = createDoubleStar();
  const moon = createMoon(renderer, -4);
  const sun = createSun(renderer, stage.screen);
  const eruptions = createEruptions(stage.screen, sun.uniforms.flares.value);
  const earth = createEarth(renderer, stage.screen, moon.map.texture);
  /** The middle of the sun on this canvas, and its radius. */
  const sunPlace = new Vector3();
  let moonRadius = 0;
  scene.add(ground.points, rocks.mesh, hole.sheet, pulsar.sheet, comet.points, explodedStar.sheet, doubleStar.group, moon.sheet, sun.sheet, ...eruptions.points, ...earth.things);

  let width = 0;
  let height = 0;
  // A slow device gets a picture with fewer pixels, so that the movement stays smooth.
  let mostRatio = 2;
  /** For how many milliseconds the picture has been slow. */
  let slowTime = 0;
  let lastDraw = 0;
  const getRatio = () => Math.min(mostRatio, window.devicePixelRatio);

  /** Counts time and not frames, because a very slow device draws few frames before the visitor gives up. */
  function keepUp() {
    const passed = performance.now() - lastDraw;
    lastDraw += passed;
    // After a pause there is nothing to learn from the gap.
    if (passed > 1500) return;
    slowTime = passed > 30 ? slowTime + Math.min(passed, 300) : Math.max(0, slowTime - passed * 2);
    if (slowTime < 1200) return;
    slowTime = 0;
    const next = passed > 120 ? RATIOS.at(-1) : RATIOS.find((ratio) => ratio < getRatio());
    if (!next || next >= getRatio()) return;
    mostRatio = next;
    renderer.setPixelRatio(next);
  }

  /** Hangs something in the sky so that we see it at this place on the screen. The size is in pixels. */
  function hang(thing: Object3D, side: "landscape" | "network", x: number, y: number, size: number) {
    const tall = Math.tan((VIEW * Math.PI) / 360);
    const place = new Vector3(((x / width) * 2 - 1) * tall * (width / height), (1 - (y / height) * 2) * tall, -1);
    thing.scale.setScalar((size * 2 * tall * FAR) / height);
    place.multiplyScalar(FAR).applyAxisAngle(new Vector3(0, 1, 0), side === "network" ? -NETWORK_TURN : 0);
    thing.position.copy(place);
    thing.lookAt(0, 0, 0);
  }

  /** Everything gets a place where the page has room for it. */
  function arrange({ left, top, width: boxWidth, height: boxHeight }: Box) {
    const isWide = left > 0;
    if (isWide) {
      const size = Math.min(width / 1440, height / 900);
      hang(hole.sheet, "landscape", left + 40 * size, 180 * size, 21 * REACH * size);
      hang(pulsar.sheet, "landscape", width * 0.4, height * 0.12, 95 * size);
      moonRadius = 100 * size;
      hang(moon.sheet, "landscape", width * 0.19, height * 0.895, moonRadius * 1.5);
      comet.fit(new Vector2(width, height), new Vector2(width * 1.02, height * 0.05), new Vector2(width * 0.62, height * 0.95), 330 * size);
      hang(explodedStar.sheet, "network", left - 150 * size, 158 * size, 172 * size);
      hang(doubleStar.group, "network", width * 0.18, height * 0.87, 170 * size);
    } else {
      hang(hole.sheet, "landscape", boxWidth * 0.25, top + 40, 10 * REACH);
      hang(pulsar.sheet, "landscape", boxWidth * 0.9, top + 20, 40);
      moonRadius = 36;
      hang(moon.sheet, "landscape", boxWidth * 0.87, height - 272, moonRadius * 1.5);
      comet.fit(new Vector2(width, height), new Vector2(width * 1.05, top * 0.4), new Vector2(width * 0.1, top + boxHeight * 1.2), 200);
      hang(explodedStar.sheet, "network", boxWidth * 0.86, top + 28, 62);
      hang(doubleStar.group, "network", boxWidth * 0.8, height - 215, 78);
    }
    hole.sheet.rotateZ(-0.3);
  }

  return {
    /** "box" is where the playground's own picture is on this canvas. */
    fit(box: Box) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(getRatio());
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      stage.box.value.set(box.left, box.top, box.width, box.height);
      stage.screen.value.set(width, height);
      arrange(box);
    },
    shapeGround: (hills: number, lowest: Point) => ground.shape(hills, lowest),
    /** Something explodes on the sun. "angle" says on which side. */
    erupt: eruptions.erupt,
    draw({ clock, progress, turn, shine, waves, sun: own }: Moment) {
      if (!width || !height) return;
      keepUp();
      const time = clock / 1000;
      const ratio = getRatio();
      const flown = progress * progress * (3 - 2 * progress);
      // The sky follows a little when the visitor turns the landscape. That makes it feel far away.
      // On a phone a small turn is already a big part of the screen.
      const aside = 0.07 * Math.min(1, camera.aspect) * Math.sin(turn - 0.5) * (1 - flown) + 0.012 * Math.sin(time * 0.21);
      camera.rotation.set(0.008 * Math.sin(time * 0.17), -NETWORK_TURN * flown - aside, 0.12 * Math.sin(flown * Math.PI));
      // On the way there everything rushes past.
      camera.fov = VIEW + 26 * Math.sin(flown * Math.PI);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      sky.time.value = time;
      sky.ratio.value = ratio;
      stage.turn.value = turn;

      const here = Math.max(0, 1 - progress * 5);
      ground.points.visible = rocks.mesh.visible = here > 0;
      ground.uniforms.time.value = rocks.uniforms.time.value = time;
      ground.uniforms.ratio.value = ratio;
      ground.uniforms.shine.value = shine;
      ground.uniforms.strength.value = rocks.uniforms.strength.value = here;
      ground.uniforms.waves.value.set(waves[0] ?? -1, waves[1] ?? -1, waves[2] ?? -1);

      hole.sheet.visible = pulsar.sheet.visible = progress < 1;
      explodedStar.sheet.visible = doubleStar.group.visible = progress > 0;
      sunPlace.set(stage.box.value.x + own.x, stage.box.value.y + own.y, own.radius);
      sun.place.set(sunPlace.x, sunPlace.y, own.radius * SUN_REACH);
      sun.sheet.visible = own.strength > 0;
      for (const thing of earth.things) thing.visible = own.strength > 0;
      sun.update(time, shine, own.strength);
      eruptions.update(time, ratio, sunPlace, own.strength);
      earth.update(time, ratio, sunPlace, own.strength);
      moon.update(time, moonRadius * ratio);
      moon.sheet.visible = progress < 1 && moon.isReady();
      hole.update(time);
      pulsar.update(time);
      explodedStar.update(time);
      doubleStar.update(time, ratio);
      comet.update(time + 9, ratio, here);
      renderer.render(scene, camera);
    },
    stop() {
      scene.traverse((thing) => {
        if (thing instanceof Points || thing instanceof Mesh) {
          thing.geometry.dispose();
          thing.material.dispose();
        }
      });
      for (const thing of [clouds, hole, explodedStar, moon, sun, earth]) thing.dispose();
      renderer.dispose();
    },
  };
}

export type Cosmos = ReturnType<typeof showCosmos>;
