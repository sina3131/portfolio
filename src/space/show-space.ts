import {
  AdditiveBlending,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  Group,
  Line,
  Mesh,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { createPaints } from "@/ship/paint";
import { createFilm } from "@/universe/film";
import { isSmallScreen } from "@/universe/maps";
import { createMirror } from "@/universe/mirror";
import { hasNoGraphicsCard } from "@/universe/power";
import { type Body, type BodyName, createBody } from "./bodies";
import { getHandStep, roundTime, type Lessons } from "./guide";
import { createFollower, nearestTurn } from "./motion";
import { bestTurn, placeCompanies, placeProjects } from "./places";
import { createPace } from "./pace";
import { createObject, type ObjectName } from "./objects";
import { createRiver } from "./river";
import { createSky } from "./sky";

/** Where the visitor is. No company: at the line. No project: inside a company. */
export type Level = { company?: string; project?: string };

export type SpaceCompany = { id: string; body: BodyName; projects: { id: string; form: ObjectName }[] };

type Settings = {
  companies: SpaceCompany[];
  level: Level;
  /** The line is part of a longer page, so the page must still scroll. */
  isEmbedded: boolean;
  /** The name of a company or project, as an element on the page. */
  findLabel: (address: string) => HTMLElement | null;
  /** The hand that shows how the space works. */
  hand: HTMLElement;
  choose: (address: string) => void;
};

type Node = {
  address: string;
  place: Vector3;
  size: number;
  strength: ReturnType<typeof createFollower>;
  /** From 0 to 1 while somebody points at it. */
  call: ReturnType<typeof createFollower>;
  /** When its heart started to beat the last time. */
  beatAt: number;
};
/** A project is a thing in space. It is only built when somebody comes to see it. */
type Project = Node & { object: Group; form: ObjectName; isBuilt: boolean; grow: ReturnType<typeof createFollower>; gather: ReturnType<typeof createFollower> };
/** A company is a world of its own, and its projects go around it. */
type Company = Node & { id: string; body: Body; scale: ReturnType<typeof createFollower>; orbit: Line<BufferGeometry, ShaderMaterial>; projects: Project[] };

/** A slow device skips pictures, so that everything still moves at the right speed. */
const LONGEST_FRAME = 0.2;
/** How long a computer without a graphics card collects news before it draws, in milliseconds. */
const PATIENCE_WEAK = 300;
const LOOK_AROUND = 0.0052;
/** One heart after another beats, so that the shapes look alive. In seconds. */
const BEAT_TIME = 1.5;
const BEAT_PAUSE = 1.8;
/** The hand comes back when the visitor has done nothing for this long. */
const PATIENCE = 5;

/** What the hand still has to show. It stops with everything that the visitor has done once. */
const lessons: Lessons = { drag: true, choose: true };

/** The address of a place in the space, like "substorm/live-voice". */
export const toAddress = ({ company, project }: Level) => [company, project].filter(Boolean).join("/");

/** Shows the space on a canvas until stop() is called. It knows nothing about React. */
export function showSpace(canvas: HTMLCanvasElement, settings: Settings) {
  const { isEmbedded } = settings;
  // Without a graphics card there is one good picture instead of many slow ones.
  const isWeak = hasNoGraphicsCard();
  const isCalm = isWeak || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ canvas, powerPreference: "high-performance" });
  const film = createFilm(renderer, { glowing: 0.08, corners: 0.3 });
  const camera = new PerspectiveCamera(42, 1, 0.1, 160);
  /** The stars, the planets far away, and everything that is here. Each is drawn on top of the one before. */
  const [stars, planets, scene] = [new Scene(), new Scene(), new Scene()];
  renderer.autoClear = false;

  let width = 0;
  let height = 0;
  let isTall = false;
  let isWide = true;
  let level = settings.level;
  let companies: Company[] = [];
  let path: ReturnType<typeof createRiver> | null = null;
  let sky: ReturnType<typeof createSky> | null = null;
  let clock = 0;
  const pace = createPace(renderer);
  const getRatio = () => (isWeak ? 1 : pace.getRatio());
  // The sway has its own clock. It stops while somebody points at a name, so that the name stands still.
  let sway = 0;
  let lastTime = 0;
  let waiting = 0;
  let frame = 0;
  let isVisible = true;
  let isLeaving = false;
  let pointedAt: string | null = null;
  let nextBeat = 2;
  let beatCount = 0;
  let guideTime = -1.5;
  let guideRound = 0;
  let guidedTo: string | null = null;

  // The camera always looks at a middle, from an angle and a distance.
  const middle = { x: createFollower(0, 0.75), y: createFollower(0, 0.75), z: createFollower(0, 0.75) };
  const turn = createFollower(0, 0.6);
  const tilt = createFollower(0.12, 0.6);
  const distance = createFollower(16, 0.8);
  // Moves the picture aside to make room for text. 0.2 is a fifth of the screen.
  const asideX = createFollower(0, 0.7);
  const asideY = createFollower(0, 0.7);
  const camerasOwn = [middle.x, middle.y, middle.z, turn, tilt, distance, asideX, asideY];

  // The hand really turns the space, but it gives everything back.
  const guideTurn = createFollower(0, 0.16);
  const guideStrength = createFollower(0, 0.25);
  const riverStrength = createFollower(1, 0.6);

  // ---- Building the space ----

  /** The light that falls on the companies. It comes from the same side as in the sky. */
  const sun = { value: new Vector3(-0.62, 0.5, 0.6).normalize() };

  function createWorld(address: string, name: BodyName, place: Vector3, size: number) {
    const body = createBody(name, { sun, isSmall: isSmallScreen(), isWeak, paints, onReady: requestDraw });
    body.root.position.copy(place);
    scene.add(body.root);
    return { address, place, body, size, strength: createFollower(0, 0.45), scale: createFollower(1, 0.9), call: createFollower(0, 0.5), beatAt: -9 };
  }

  function createProject(address: string, form: ObjectName, place: Vector3, size: number): Project {
    const object = new Group();
    object.position.copy(place);
    object.visible = false;
    scene.add(object);
    return {
      address,
      place,
      object,
      form,
      isBuilt: false,
      size,
      strength: createFollower(0, 0.35),
      grow: createFollower(1, 0.9),
      gather: createFollower(0, 1),
      call: createFollower(0, 0.4),
      beatAt: -9,
    };
  }

  // The lamps and the metal are for the two robots and the projects.
  const paints = createPaints();
  const lamp = new DirectionalLight("#ffeed9", 5.6);
  lamp.position.copy(sun.value).multiplyScalar(30);
  const rim = new DirectionalLight("#6fa4ff", 2.4);
  rim.position.set(20, -6, -16);
  scene.add(lamp, rim);
  scene.environment = createMirror(renderer, sun.value, new Color(0.12, 0.2, 0.42), isWeak);
  scene.environmentIntensity = 1.7;

  /** Builds one thing that is needed and not there yet. One for each frame, so that nothing ever stops. */
  function buildNext() {
    const next = findHere().company?.projects.toSorted((a, b) => Number(b.address === toAddress(level)) - Number(a.address === toAddress(level))).find(({ isBuilt }) => !isBuilt);
    if (!next) return false;
    next.object.add(createObject(next.form, paints));
    next.isBuilt = true;
    return true;
  }

  function build() {
    companies.forEach(removeCompany);
    removePath();
    const spots = placeCompanies(isTall);
    companies = settings.companies.map(({ id, body, projects }, i) => {
      const place = new Vector3(spots[i].x, spots[i].y, spots[i].z);
      const around = placeProjects(projects.length, isTall);
      const spotOf = (j: number) => place.clone().add(new Vector3(around[j].x, around[j].y, around[j].z));
      return {
        ...createWorld(id, body, place, isTall ? 1.05 : 1.75),
        id,
        orbit: createOrbit(projects.map((_, j) => spotOf(j))),
        projects: projects.map((project, j) =>
          createProject(`${id}/${project.id}`, project.form, spotOf(j), isTall ? 0.56 : 0.92),
        ),
      };
    });
    path = createPath();
    scene.add(path.river);
    if (!sky) {
      sky = createSky(renderer, getComputedStyle(canvas).getPropertyValue("--font-geist-mono") || "monospace", { isWeak, isSmall: isSmallScreen(), onChange: requestDraw });
      stars.add(sky.group);
      planets.add(sky.planets);
    }
    sky.fit(isTall);
  }

  /** The way that the projects go around their company. */
  function createOrbit(spots: Vector3[]) {
    const curve = new CatmullRomCurve3(spots.length > 2 ? spots : [spots[0], spots[0].clone().lerp(spots[1], 0.5).setZ(spots[0].z + 1.4), spots[1], spots[0].clone().lerp(spots[1], 0.5).setZ(spots[0].z - 1.4)], true);
    const material = new ShaderMaterial({
      vertexShader: "varying float far; void main() { vec4 seen = modelViewMatrix * vec4(position, 1.0); far = -seen.z; gl_Position = projectionMatrix * seen; }",
      fragmentShader: "uniform float strength; varying float far; void main() { gl_FragColor = vec4(vec3(0.34, 0.6, 1.0) * strength * 0.3 * clamp(1.7 - far * 0.075, 0.15, 1.0), 1.0); }",
      uniforms: { strength: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const orbit = new Line(new BufferGeometry().setFromPoints(curve.getPoints(240)), material);
    orbit.frustumCulled = false;
    orbit.visible = false;
    scene.add(orbit);
    return orbit;
  }

  /** The way through all companies: a river of stars, from the first job to now. */
  function createPath() {
    const spots = companies.map(({ place }) => place).toReversed();
    const before = isTall ? new Vector3(-2.6, -8.5, -3) : new Vector3(-13, -1.4, -5);
    const after = isTall ? new Vector3(-1.8, 8.8, 4) : new Vector3(13, 2.2, 5.5);
    // The river passes below the companies, so that they stay easy to see.
    const below = (spot: Vector3) => spot.clone().add(new Vector3(0, isTall ? -0.5 : -0.75, -0.5));
    const curve = new CatmullRomCurve3([before, ...spots.map(below), after]);
    const count = isTall ? 6000 : 13000;
    const places: number[] = [];
    const along: number[] = [];
    const [point, ahead, side, up] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
    // Most stars are close to the middle of the river, and a few have drifted far away.
    const drift = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    for (let i = 0; i < count; i++) {
      const share = Math.random();
      curve.getPoint(share, point);
      curve.getTangent(share, ahead);
      side.crossVectors(ahead, new Vector3(0.2, 1, 0.3)).normalize();
      up.crossVectors(ahead, side);
      // Close to a company, its gravity spreads the river out.
      const near = Math.min(...spots.map((spot) => spot.distanceTo(point)));
      const wide = (0.5 + 1.5 * Math.exp(-near * near * 0.22)) * (i % 9 ? 1 : 2.6);
      // Three streams wind around each other.
      const angle = share * 17 + (i % 3) * 2.1;
      const [a, b] = [Math.cos(angle) * wide * 0.42 + drift() * wide * 0.62, Math.sin(angle) * wide * 0.12 + drift() * wide * 0.2];
      places.push(point.x + side.x * a + up.x * b, point.y + side.y * a + up.y * b, point.z + side.z * a + up.z * b);
      along.push(share);
    }
    return createRiver(places, along);
  }

  /** The materials belong to the paints, so only the shapes go. */
  const clear = (root: Group) =>
    root.traverse((thing) => {
      if (thing instanceof Mesh || thing instanceof Points) thing.geometry.dispose();
    });

  function removePath() {
    if (!path) return;
    scene.remove(path.river);
    path.river.geometry.dispose();
    path.river.material.dispose();
  }

  function removeCompany({ body, orbit, projects }: Company) {
    scene.remove(body.root, orbit, ...projects.map(({ object }) => object));
    [body.root, ...projects.map(({ object }) => object)].forEach(clear);
    body.root.traverse((thing) => {
      if (thing instanceof Mesh || thing instanceof Points) thing.material.dispose();
    });
    orbit.geometry.dispose();
    orbit.material.dispose();
  }

  // ---- Moving between the levels ----

  const findHere = () => {
    const company = companies.find(({ id }) => id === level.company);
    return { company, project: company?.projects.find(({ address }) => address === toAddress(level)) };
  };

  /** Sets where everything should go. The followers take care of the way there. */
  function aim() {
    const { company, project } = findHere();
    const look = (at: Vector3) => {
      middle.x.target = at.x;
      middle.y.target = at.y;
      middle.z.target = at.z;
    };

    if (project && company) {
      look(project.place);
      // We stand outside and look in, so that the rest of the company is behind the project.
      const out = project.place.clone().sub(company.place);
      turn.target = nearestTurn(Math.atan2(out.x, out.z) + 0.25, turn.value);
      tilt.target = 0.2;
      distance.target = isWide ? 5.6 : isTall ? 8.4 : 6.5;
      asideX.target = isWide ? 0.22 : 0;
      asideY.target = isWide ? 0 : 0.3;
    } else if (company) {
      look(company.place);
      turn.target = nearestTurn(bestTurn(company.projects.length, isTall), turn.value);
      tilt.target = isTall ? 0.05 : company.projects.length > 3 ? 0.46 : company.projects.length > 2 ? 0.42 : 0.2;
      // A narrow screen needs more distance, or the shapes at the sides are cut off.
      const further = Math.max(1, 1.6 / (width / height));
      distance.target = isTall ? 15.2 : (company.projects.length > 3 ? 12.8 : 10.5) * further;
      asideX.target = isWide ? (width < 1280 ? -0.14 : -0.1) : 0;
      asideY.target = isTall ? -0.075 : company.projects.length > 3 ? 0.075 : -0.02;
    } else {
      look(new Vector3(0, 0, 0));
      turn.target = nearestTurn(isTall ? 0 : -0.16, turn.value);
      tilt.target = 0.1;
      distance.target = isTall ? 21.5 : Math.max(13.5, (width / height < 1.3 ? 32 : 28) / (width / height));
      asideX.target = 0;
      asideY.target = isWide ? (isEmbedded ? -0.03 : 0) : isEmbedded ? -0.05 : -0.075;
    }

    for (const node of companies) {
      const isHere = node === company;
      node.strength.target = !company || isHere ? 1 : 0;
      // Inside a company its world is in the middle. On a phone it is far behind the projects.
      node.scale.target = !company ? 1 : isTall ? 1.9 : project ? 0.95 : company.projects.length > 3 ? 0.62 : 0.72;
      for (const one of node.projects) {
        one.strength.target = isHere && (!project || one === project) ? 1 : 0;
        one.gather.target = isHere ? 1 : 0;
        one.grow.target = one === project ? 1.25 : 1;
      }
    }

    if (isCalm) finish();
    requestDraw();
  }

  const allFollowers = () => [
    ...camerasOwn,
    ...companies.flatMap(({ strength, scale, call, projects }) => [strength, scale, call, ...projects.flatMap((one) => [one.strength, one.grow, one.gather, one.call])]),
  ];
  const finish = () => allFollowers().forEach((one) => one.jump(one.target));

  // ---- Drawing ----

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    widths = new WeakMap();
    renderer.setPixelRatio(getRatio());
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const wasTall = isTall;
    isTall = width / height < 0.8;
    isWide = width >= 1024;
    if (!companies.length || wasTall !== isTall) {
      const isFirst = !companies.length;
      build();
      aim();
      finish();
      if (isFirst && !isCalm) {
        // Everything gathers while we arrive.
        for (const node of companies) {
          for (const one of node.projects) one.gather.jump(0);
        }
        if (!isEmbedded) distance.jump(distance.target * (level.company ? 1.9 : 1.35));
        aim();
      }
    } else aim();
  }

  /** How many pixels a length of 1 is, this far away. */
  const toScreen = (far: number) => height / (2 * Math.tan((camera.fov * Math.PI) / 360) * far);

  const seen = new Vector3();
  let widths = new WeakMap<HTMLElement, number>();
  function placeLabel(node: Node, isShown: boolean, low = 1.3) {
    const label = settings.findLabel(node.address);
    if (!label) return;
    seen.copy(node.place).project(camera);
    const far = camera.position.distanceTo(node.place);
    // Measured on the screen, so that the name is below the shape from every angle.
    const below = toScreen(far) * node.size * low;
    const isInFront = seen.z < 1;
    // Names at the back are smaller and weaker, but never too weak to read.
    const near = level.company ? Math.min(1, Math.max(0, (distance.value + 4 - far) / 8)) : 1;
    // A name never leaves the screen, also when its shape does a little.
    const half = (widths.get(label) ?? widths.set(label, label.offsetWidth).get(label)!) / 2 + 8;
    const across = Math.min(width - half, Math.max(half, ((seen.x + 1) / 2) * width));
    label.style.transform = `translate(-50%, 0) translate(${across}px, ${((1 - seen.y) / 2) * height + below}px) scale(${level.company ? 0.86 + 0.14 * near : 1})`;
    label.style.opacity = isShown && isInFront ? String(0.72 + 0.28 * near) : "0";
    label.style.zIndex = String(Math.round(100 - far * 2));
    label.style.visibility = isShown && isInFront ? "visible" : "hidden";
  }

  // ---- Showing how it works ----

  const isMarked = ({ address }: Node) => address === (pointedAt ?? guidedTo);
  const getPulse = ({ beatAt }: Node) => Math.min(1, (clock - beatAt) / BEAT_TIME);

  /** Lets one heart beat, from the oldest job to the newest. */
  function beat() {
    if (clock < nextBeat) return;
    nextBeat = clock + BEAT_PAUSE;
    const nodes = nodesHere();
    if (nodes.length && !guidedTo) nodes[nodes.length - 1 - (beatCount++ % nodes.length)].beatAt = clock;
  }

  /** The shape that the hand goes to in this round. It starts with the one in the middle. */
  const findGoal = () => {
    const nodes = nodesHere();
    return nodes[(Math.floor(nodes.length / 2) + guideRound) % nodes.length] as Node | undefined;
  };

  /** Moves the hand on, or takes it away as soon as the visitor does something. */
  function guide(passed: number) {
    guideTime += passed;
    const isNeeded = (lessons.drag || lessons.choose) && !pressed && !pointedAt && nodesHere().length > 0;
    if (!isNeeded) guideTime = Math.min(guideTime, -PATIENCE);
    if (guideTime > roundTime(lessons)) {
      guideTime = 0;
      guideRound++;
    }
    const step = getHandStep(guideTime, lessons);
    guideStrength.target = isNeeded && guideTime > 0 ? step.strength : 0;
    guideStrength.move(passed);
    guideTurn.target = isNeeded ? -step.pull * pullWidth() * LOOK_AROUND : 0;
    guideTurn.move(passed);

    const goal = findGoal();
    const wasGuidedTo = guidedTo;
    guidedTo = isNeeded && goal && step.hasTapped && step.strength > 0.5 ? goal.address : null;
    if (guidedTo && !wasGuidedTo) goal!.beatAt = clock;
  }

  const pullWidth = () => Math.min(95, width * 0.15);

  /** Puts the hand on the screen. Its fingertip is the point that counts. */
  function placeHand() {
    const { hand: element } = settings;
    element.style.opacity = String(guideStrength.value);
    const goal = findGoal();
    // While it goes away, it stays where it was.
    if (!goal || guideTime < 0) return;
    const step = getHandStep(guideTime, lessons);
    seen.copy(goal.place).project(camera);
    const start = { x: width * (isTall && level.company ? 0.5 : 0.63) + step.pull * pullWidth(), y: height * 0.52 };
    const end = { x: ((seen.x + 1) / 2) * width, y: ((1 - seen.y) / 2) * height };
    const x = start.x + (end.x - start.x) * step.arrived;
    const y = start.y + (end.y - start.y) * step.arrived;
    element.style.transform = `translate(${x}px, ${y}px) scale(${(step.isDown ? 0.86 : 1) * (isWide ? 1.25 : 1)})`;
    element.toggleAttribute("data-down", step.isDown);
  }

  function draw(time: number) {
    frame = 0;
    if (!width || !height || !isVisible) return;
    const passed = lastTime ? Math.min(LONGEST_FRAME, (time - lastTime) / 1000) : 0.016;
    lastTime = time;
    if (!isWeak) pace.keepUp();
    if (!isCalm) {
      clock += passed;
      if (!pointedAt) sway += passed;
      const faster = isLeaving ? 1.35 : 1;
      for (const one of allFollowers()) one.move(passed, faster);
    }

    if (!isCalm) {
      beat();
      guide(passed);
    }

    const [x, y, z] = [middle.x.value, middle.y.value, middle.z.value];
    const flat = Math.cos(tilt.value) * distance.value;
    // The camera sways a little, so that the depth is easy to see.
    const angle = turn.value + (isCalm ? 0 : Math.sin(sway * 0.3) * (level.project ? 0.12 : 0.07)) + guideTurn.value;
    camera.position.set(x + Math.sin(angle) * flat, y + Math.sin(tilt.value) * distance.value, z + Math.cos(angle) * flat);
    camera.lookAt(x, y, z);
    camera.setViewOffset(width, height, asideX.value * width, asideY.value * height, width, height);
    camera.updateMatrixWorld();

    if (isCalm) while (buildNext());
    else buildNext();

    const isAtLine = !level.company;
    let pathStrength = 1;
    for (const node of companies) {
      const { body, projects, orbit } = node;
      node.call.target = isAtLine && isMarked(node) ? 1 : 0;
      const isHere = level.company === node.id;
      if (!isAtLine) pathStrength = 0.3;
      // A world that is not here shrinks into the distance.
      const beat = isAtLine ? 0.5 * Math.sin(Math.PI * getPulse(node)) : 0;
      const call = Math.min(1, node.call.value + beat * 0.7);
      body.root.visible = node.strength.value > 0.01;
      body.root.scale.setScalar(node.size * Math.max(0.001, node.strength.value) * node.scale.value * (1 + 0.05 * node.call.value));
      body.root.position.copy(node.place);
      if (isTall) body.root.position.addScaledVector(camera.getWorldDirection(seen), 14 * (node.scale.value - 1) * node.strength.value);
      if (body.root.visible) body.update(clock, call, camera.position);
      placeLabel(node, isAtLine && !isLeaving, body.below);
      orbit.material.uniforms.strength.value = projects[0].strength.value * (level.project ? 0.4 : 1);
      orbit.visible = orbit.material.uniforms.strength.value > 0.01 && !isTall;
      for (const one of projects) {
        one.call.target = isMarked(one) ? 1 : 0;
        // It arrives from far away, and grows while it turns into its place.
        const there = one.gather.value * one.strength.value;
        one.object.visible = one.isBuilt && there > 0.01;
        one.object.scale.setScalar(one.size * one.grow.value * Math.max(0.001, there) * (1 + 0.1 * one.call.value + (level.project ? 0 : 0.05 * Math.sin(Math.PI * getPulse(one)))));
        one.object.rotation.y = turn.value + Math.sin(clock * 0.35 + one.place.x) * 0.45 + (1 - one.gather.value) * 2.4;
        one.object.position.copy(one.place).setY(one.place.y + 0.06 * Math.sin(clock * 0.6 + one.place.z));
        placeLabel(one, isHere && !level.project);
      }
    }
    riverStrength.target = pathStrength;
    if (isCalm) riverStrength.jump(pathStrength);
    else riverStrength.move(passed);
    if (path) {
      path.uniforms.time.value = clock;
      path.uniforms.pixel.value = (height * getRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      path.uniforms.strength.value = riverStrength.value;
      path.uniforms.hand.value = hand;
    }
    // Behind the text about a project the sky is calmer.
    sky?.update(clock, camera, getRatio(), level.project ? 0.8 : 1);
    placeHand();
    if (isCalm) sky?.finish();
    film.start();
    renderer.clear();
    renderer.render(stars, camera);
    renderer.render(planets, camera);
    renderer.clearDepth();
    renderer.render(scene, camera);
    film.show(clock);
    if (!isCalm) requestDraw();
  }

  function requestDraw() {
    // On the way out of a page, a slow picture would only hold the next page back.
    if (!isVisible || (isWeak && isLeaving)) return;
    // Without a graphics card one picture takes a second or more. So it waits until the maps and shapes that arrive
    // together are there, and the page can answer a click before it starts.
    if (isWeak) waiting ||= window.setTimeout(() => ((waiting = 0), (frame ||= requestAnimationFrame(draw))), PATIENCE_WEAK);
    else frame ||= requestAnimationFrame(draw);
  }

  // ---- The visitor's hand ----

  const hand = new Vector3(0, 0, 99);
  const ray = new Raycaster();
  const wall = new Plane();
  const point = new Vector2();
  let pressed: { x: number; y: number; turn: number; tilt: number; hasMoved: boolean } | null = null;
  const fingers = new Map<number, { x: number; y: number }>();
  let pinch = 0;

  const nodesHere = (): Node[] => {
    if (level.project || isLeaving) return [];
    return level.company ? (findHere().company?.projects ?? []) : companies;
  };

  /** The shape under the hand, if there is one. The closest to us wins. */
  function findNode(x: number, y: number): Node | null {
    let best: Node | null = null;
    let closest = Infinity;
    for (const node of nodesHere()) {
      seen.copy(node.place).project(camera);
      const far = camera.position.distanceTo(node.place);
      const reach = node.size * 1.25 * toScreen(far);
      const gap = Math.hypot(((seen.x + 1) / 2) * width - x, ((1 - seen.y) / 2) * height - y);
      if (gap < reach && far < closest) [best, closest] = [node, far];
    }
    return best;
  }

  function onDown(event: PointerEvent) {
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pressed = { x: event.clientX, y: event.clientY, turn: turn.target, tilt: tilt.target, hasMoved: false };
  }

  function onMove(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [event.clientX - box.left, event.clientY - box.top];
    point.set((x / width) * 2 - 1, 1 - (y / height) * 2);
    ray.setFromCamera(point, camera);
    // The hand is on an invisible wall through the middle, that always faces us.
    wall.setFromNormalAndCoplanarPoint(camera.getWorldDirection(seen), new Vector3(middle.x.value, middle.y.value, middle.z.value));
    if (!ray.ray.intersectPlane(wall, hand)) hand.set(0, 0, 99);

    if (fingers.has(event.pointerId)) fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size === 2 && !isEmbedded) {
      const [a, b] = [...fingers.values()];
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom(pinch / gap);
      pinch = gap;
      if (pressed) pressed.hasMoved = true;
      return;
    }
    if (pressed) {
      const [across, down] = [event.clientX - pressed.x, event.clientY - pressed.y];
      if (Math.hypot(across, down) > 7) pressed.hasMoved = true;
      if (pressed.hasMoved) {
        lessons.drag = false;
        const room = level.company ? Infinity : 0.75;
        turn.target = Math.min(room, Math.max(-room, pressed.turn - across * LOOK_AROUND));
        if (!isEmbedded) tilt.target = Math.min(1.1, Math.max(-0.7, pressed.tilt + down * LOOK_AROUND * 0.7));
      }
    } else if (event.pointerType === "mouse" && event.target === canvas) {
      // Somebody who moves the mouse here is trying it out. The hand waits.
      guideTime = -PATIENCE;
      mark(findNode(x, y)?.address ?? null);
    }
    if (isCalm) finish();
    requestDraw();
  }

  function mark(address: string | null) {
    pointedAt = address;
    canvas.style.cursor = address ? "pointer" : "grab";
  }

  function onUp(event: PointerEvent) {
    if (pressed && !pressed.hasMoved && event.target === canvas) {
      const box = canvas.getBoundingClientRect();
      const node = findNode(event.clientX - box.left, event.clientY - box.top);
      if (node) settings.choose(node.address);
    }
    onCancel(event);
  }

  function onCancel(event: PointerEvent) {
    fingers.delete(event.pointerId);
    pinch = 0;
    pressed = null;
    if (event.pointerType !== "mouse") hand.set(0, 0, 99);
  }

  function zoom(times: number) {
    const [closest, furthest] = level.project ? [3.4, 8] : level.company ? [8, 19] : [11, 24];
    distance.target = Math.min(furthest, Math.max(closest, distance.target * times));
    if (isCalm) finish();
    requestDraw();
  }

  function onWheel(event: WheelEvent) {
    event.preventDefault();
    zoom(Math.exp(event.deltaY * 0.0011));
  }

  const resizing = new ResizeObserver(() => {
    measure();
    requestDraw();
  });
  const watching = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    lastTime = 0;
    requestDraw();
  });
  resizing.observe(canvas);
  watching.observe(canvas);
  canvas.addEventListener("pointerdown", onDown);
  if (!isEmbedded) canvas.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);

  return {
    /** Flies to another level. */
    go(next: Level) {
      if (toAddress(next) === toAddress(level)) return;
      if (next.company) lessons.choose = false;
      level = next;
      isLeaving = false;
      guideTime = -PATIENCE;
      pointedAt = null;
      aim();
    },
    /** Rushes into a company, just before the page changes. */
    leaveTo(company: string) {
      lessons.choose = false;
      level = { company };
      isLeaving = true;
      clearTimeout(waiting);
      waiting = 0;
      aim();
    },
    /** Marks a shape while its name has the focus or the mouse, and turns it towards us. */
    pointAt(address: string | null, shouldTurn = false) {
      mark(address);
      const { company } = findHere();
      const node = company?.projects.find((one) => one.address === address);
      if (shouldTurn && node && company && !level.project) {
        const out = node.place.clone().sub(company.place);
        turn.target = nearestTurn(Math.atan2(out.x, out.z), turn.value);
        if (isCalm) finish();
      }
      requestDraw();
    },
    stop() {
      isVisible = false;
      clearTimeout(waiting);
      cancelAnimationFrame(frame);
      resizing.disconnect();
      watching.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      companies.forEach(removeCompany);
      removePath();
      paints.dispose();
      film.dispose();
      sky?.dispose();
      renderer.dispose();
    },
  };
}

export type SpaceView = ReturnType<typeof showSpace>;
