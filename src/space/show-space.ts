import {
  CanvasTexture,
  CatmullRomCurve3,
  Group,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { createForm, leans, type FormName, type Mark } from "./forms";
import { getHandStep, roundTime, type Lessons } from "./guide";
import { createShape, type Colours, type Shape } from "./marks";
import { createFollower, nearestTurn } from "./motion";
import { bestTurn, placeCompanies, placeProjects } from "./places";
import { createPace } from "./pace";
import { createSky } from "./sky";

/** Where the visitor is. No company: at the line. No project: inside a company. */
export type Level = { company?: string; project?: string };

type Item = { id: string; form: FormName; tools: string[] };
export type SpaceCompany = Item & { projects: Item[] };

type Settings = {
  companies: SpaceCompany[];
  level: Level;
  colours: Colours;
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
  shape: Shape;
  size: number;
  strength: ReturnType<typeof createFollower>;
  grow: ReturnType<typeof createFollower>;
  gather: ReturnType<typeof createFollower>;
  /** When its heart started to beat the last time. */
  beatAt: number;
};
type Company = Node & { id: string; projects: Node[]; tools: string[] };

/** A slow device skips pictures, so that everything still moves at the right speed. */
const LONGEST_FRAME = 0.2;
const GROWN = 9;
/** How big one mark is, for a shape of size 1. */
const MARK = 0.024;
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
  const { colours, isEmbedded } = settings;
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  const camera = new PerspectiveCamera(42, 1, 0.1, 80);
  const scene = new Scene();

  let width = 0;
  let height = 0;
  let isTall = false;
  let isWide = true;
  let level = settings.level;
  let companies: Company[] = [];
  let path: Shape;
  let dust: Shape | null = null;
  let sky: ReturnType<typeof createSky> | null = null;
  let words: { group: Group; address: string; strength: ReturnType<typeof createFollower> }[] = [];
  let clock = 0;
  const { getRatio, keepUp } = createPace(renderer);
  // The sway has its own clock. It stops while somebody points at a name, so that the name stands still.
  let sway = 0;
  let lastTime = 0;
  let frame = 0;
  let isVisible = true;
  /** True while parts of the sky are still being painted. */
  let isWaiting = false;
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

  // ---- Building the space ----

  function createNode(address: string, form: FormName, place: Vector3, size: number): Node {
    const shape = createShape(createForm(form), { size: size * MARK, colours });
    shape.rotation.x = leans[form] ?? 0;
    shape.position.copy(place);
    shape.scale.setScalar(size);
    scene.add(shape);
    return {
      address,
      place,
      shape,
      size,
      strength: createFollower(0, 0.35),
      grow: createFollower(1, 0.9),
      gather: createFollower(0, 1),
      beatAt: -9,
    };
  }

  function build() {
    for (const { shape, projects } of companies) [shape, ...projects.map((node) => node.shape)].forEach(remove);
    if (path) remove(path);
    const spots = placeCompanies(isTall);
    companies = settings.companies.map(({ id, form, projects, tools }, i) => {
      const place = new Vector3(spots[i].x, spots[i].y, spots[i].z);
      const around = placeProjects(projects.length, isTall);
      return {
        ...createNode(id, form, place, isTall ? 1.05 : 1.75),
        id,
        tools,
        projects: projects.map((project, j) =>
          createNode(`${id}/${project.id}`, project.form, place.clone().add(new Vector3(around[j].x, around[j].y, around[j].z)), isTall ? 0.56 : 0.92),
        ),
      };
    });
    path = createPath();
    scene.add(path);
    if (!dust) {
      const marks = Array.from({ length: 420 }, (): Mark => {
        const [angle, up, far] = [Math.random() * 7, Math.random() * 2 - 1, 7 + Math.random() * 20];
        return [Math.cos(angle) * far, up * 15, Math.sin(angle) * far];
      });
      dust = createShape(marks, { size: 0.03, colours });
      sky = createSky(renderer, colours.ground, getComputedStyle(canvas).getPropertyValue("--font-geist-mono") || "monospace");
      scene.add(dust, sky.group);
    }
    sky?.fit(isTall);
  }

  /** The line through all companies: a band of marks that twists on its way. */
  function createPath(): Shape {
    const spots = companies.map(({ place }) => place).toReversed();
    const [first, last] = [spots[0], spots[spots.length - 1]];
    const before = isTall ? new Vector3(-2.6, -8.5, -3) : new Vector3(-13, -1.4, -5);
    const after = isTall ? new Vector3(-1.8, 8.8, 4) : new Vector3(13, 2.2, 5.5);
    // The band passes below the shapes, so that they stay easy to see.
    const below = (spot: Vector3) => spot.clone().add(new Vector3(0, isTall ? -0.2 : -0.35, -0.3));
    const curve = new CatmullRomCurve3([before, ...[first, ...spots.slice(1, -1), last].map(below), after]);
    const [length, across] = [isTall ? 420 : 620, 15];
    const marks: Mark[] = [];
    const along: number[] = [];
    const point = new Vector3();
    const ahead = new Vector3();
    const side = new Vector3();
    const up = new Vector3();
    for (let i = 0; i < length; i++) {
      const share = i / (length - 1);
      curve.getPoint(share, point);
      curve.getTangent(share, ahead);
      side.crossVectors(ahead, new Vector3(0.2, 0.3, 1)).normalize();
      up.crossVectors(ahead, side);
      const angle = share * 15;
      // Close to a company the band opens up around the shape.
      const near = Math.min(...spots.map((spot) => spot.distanceTo(point)));
      const wide = 0.34 + 1.25 * Math.exp(-near * near * 0.32);
      for (let j = 0; j < across; j++) {
        const far = (j / (across - 1) - 0.5) * 2 * wide;
        const [a, b] = [Math.cos(angle) * far, Math.sin(angle) * far];
        marks.push([point.x + side.x * a + up.x * b, point.y + side.y * a + up.y * b, point.z + side.z * a + up.z * b]);
        along.push(share);
      }
    }
    return createShape(marks, { size: 0.032, colours, along });
  }

  /** The tools as words that float around a project, or around everything in a company. */
  function createWords(address: string, tools: string[], center: Vector3, radius: number, size: number) {
    const group = new Group();
    group.position.copy(center);
    const font = getComputedStyle(canvas).getPropertyValue("--font-geist-mono") || "monospace";
    tools.forEach((tool, i) => {
      const sheet = document.createElement("canvas");
      const pen = sheet.getContext("2d")!;
      pen.font = `500 44px ${font}`;
      sheet.width = Math.ceil(pen.measureText(tool).width) + 16;
      sheet.height = 60;
      pen.font = `500 44px ${font}`;
      pen.fillStyle = colours.mark;
      pen.textBaseline = "middle";
      pen.fillText(tool, 8, 31);
      const word = new Sprite(new SpriteMaterial({ map: new CanvasTexture(sheet), transparent: true, depthWrite: false, opacity: 0 }));
      word.scale.set((sheet.width / 60) * size, size, 1);
      const angle = (i / tools.length) * Math.PI * 2;
      const height = Math.sin(i * 2.4) * radius * (address.includes("/") ? 0.34 : 0.62);
      word.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
      group.add(word);
    });
    scene.add(group);
    return { group, address, strength: createFollower(0, 0.5) };
  }

  function remove(shape: Shape) {
    scene.remove(shape);
    shape.geometry.dispose();
    shape.material.dispose();
  }

  function removeWords({ group }: (typeof words)[number]) {
    scene.remove(group);
    for (const word of group.children as Sprite[]) {
      word.material.map?.dispose();
      word.material.dispose();
    }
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
      tilt.target = isTall ? 0.05 : company.projects.length > 3 ? 0.44 : 0.2;
      // A narrow screen needs more distance, or the shapes at the sides are cut off.
      const further = Math.max(1, 1.6 / (width / height));
      distance.target = isTall ? 15.2 : (company.projects.length > 3 ? 12.8 : 10.5) * further;
      asideX.target = isWide ? (width < 1280 ? -0.14 : -0.1) : 0;
      asideY.target = isTall ? -0.075 : company.projects.length > 3 ? 0.045 : -0.03;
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
      node.grow.target = isHere ? GROWN : 1;
      node.strength.target = company ? (isHere ? (project ? 0.3 : 0.75) : 0) : 1;
      node.gather.target = 1;
      for (const one of node.projects) {
        one.strength.target = isHere ? (project ? (one === project ? 1 : 0.1) : 0.95) : 0;
        one.gather.target = isHere ? 1 : 0;
        one.grow.target = one === project ? 1.3 : 1;
      }
    }

    // Words are only made when somebody comes to see them.
    const wanted = toAddress(level);
    if (company && !isEmbedded && !words.some(({ address }) => address === wanted)) {
      const tools = project
        ? settings.companies.flatMap(({ id, projects }) => projects.map((one) => ({ ...one, id: `${id}/${one.id}` }))).find(({ id }) => id === wanted)!.tools
        : company.tools;
      words.push(createWords(wanted, tools, (project ?? company).place, project ? 1.95 : isTall ? 4.2 : 7.4, project ? 0.17 : 0.24));
    }
    for (const one of words) one.strength.target = one.address === wanted ? (project ? 0.95 : 0.34) : 0;
    if (isCalm) finish();
    requestDraw();
  }

  const allFollowers = () => [
    ...camerasOwn,
    ...companies.flatMap((node) => [node, ...node.projects]).flatMap(({ strength, grow, gather }) => [strength, grow, gather]),
    ...words.map(({ strength }) => strength),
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
      words.forEach(removeWords);
      words = [];
      build();
      aim();
      finish();
      if (isFirst && !isCalm) {
        // Everything gathers while we arrive.
        for (const node of companies) {
          node.gather.jump(level.company ? 1 : 0);
          node.gather.target = 1;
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
  function placeLabel(node: Node, isShown: boolean) {
    const label = settings.findLabel(node.address);
    if (!label) return;
    seen.copy(node.place).project(camera);
    const far = camera.position.distanceTo(node.place);
    // Measured on the screen, so that the name is below the shape from every angle.
    const below = toScreen(far) * node.size * (node.address.includes("/") ? 1.12 : 1.42);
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
    keepUp();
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

    const pixel = (height * getRatio()) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    const tell = (shape: Shape, strength: number, lift = 0) => {
      const { uniforms } = shape.material;
      uniforms.time.value = clock;
      uniforms.pixel.value = pixel;
      uniforms.strength.value = strength;
      uniforms.lift.value = lift;
      uniforms.hand.value = hand;
      shape.visible = strength > 0.004;
    };

    const isAtLine = !level.company;
    let pathStrength = 1;
    for (const node of companies) {
      const { shape, projects } = node;
      const isPointed = isMarked(node);
      const opened = (node.grow.value - 1) / (GROWN - 1);
      pathStrength = Math.min(pathStrength, 1 - Math.min(1, opened * 4));
      tell(shape, node.strength.value * 0.85, isAtLine ? 0.32 : 0);
      shape.material.uniforms.grow.value = node.grow.value;
      shape.material.uniforms.gather.value = node.gather.value;
      shape.material.uniforms.opened.value = opened;
      shape.material.uniforms.pulse.value = isAtLine ? getPulse(node) : 1;
      shape.material.uniforms.size.value = node.size * MARK * (1 - opened * 0.45) * (isPointed ? 1.4 : 1);
      shape.rotation.y = clock * (node.id === "face2face" ? 0 : 0.16);
      placeLabel(node, isAtLine && !isLeaving);
      for (const one of projects) {
        const isChosen = one.address === toAddress(level);
        tell(one.shape, one.strength.value * (isChosen ? 0.8 : 0.62), 0.12);
        one.shape.material.uniforms.gather.value = one.gather.value;
        one.shape.material.uniforms.grow.value = one.grow.value;
        one.shape.material.uniforms.pulse.value = level.project ? 1 : getPulse(one);
        one.shape.material.uniforms.size.value = one.size * MARK * (isMarked(one) ? 1.6 : 1);
        one.shape.rotation.y = turn.value + Math.sin(clock * 0.35 + one.place.x) * 0.45;
        placeLabel(one, level.company === node.id && !level.project);
      }
    }
    tell(path, pathStrength * 0.5, 0.55);
    if (dust) tell(dust, 0.7);
    // Behind the text about a project the sky is calmer.
    sky?.update(clock, camera, getRatio(), level.project ? 0.75 : 1, pixel);
    for (const { group, strength } of words) {
      group.visible = strength.value > 0.01;
      group.rotation.y = clock * 0.07;
      for (const word of group.children as Sprite[]) {
        // Words behind the shape are weaker.
        const near = word.getWorldPosition(seen).distanceTo(camera.position) - distance.value;
        word.material.opacity = strength.value * Math.min(1, Math.max(0.12, 0.6 - near * 0.22)) * Math.min(1, Math.max(0, (near + distance.value - 3) / 4));
      }
    }
    placeHand();
    // Without motion there is one picture first, and one more when the last things in the sky are painted.
    if (!isCalm || !isWaiting || sky!.isReady()) renderer.render(scene, camera);
    isWaiting = !sky!.isReady();
    if (!isCalm || isWaiting) requestDraw();
  }

  function requestDraw() {
    if (isVisible) frame ||= requestAnimationFrame(draw);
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
      aim();
      isLeaving = true;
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
      cancelAnimationFrame(frame);
      resizing.disconnect();
      watching.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      words.forEach(removeWords);
      for (const { shape, projects } of companies) [shape, ...projects.map((node) => node.shape)].forEach(remove);
      if (path) remove(path);
      if (dust) remove(dust);
      sky?.dispose();
      renderer.dispose();
    },
  };
}

export type SpaceView = ReturnType<typeof showSpace>;
