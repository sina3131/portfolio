import type { Cosmos, DoorName, DoorPlace } from "@/cosmos/show-cosmos";
import { createBall, createGlowBall } from "./ball";
import { createDescent, FALL_TIME, placeOf, strengthOf, type DescentNews } from "./descent";
import { createGlow } from "./glow";
import { createGlyphs } from "./glyphs";
import { goals } from "./goals";
import { groundAt, heightAt, LAMP_HEIGHT, type DescentSettings, type Point } from "./landscape";
import { toStage, type Box as Frame } from "./stage";
import { createTones, pickTone } from "./tones";
import { createNetwork, run, shareRight, train, type TrainingSettings } from "./network";

export type View = "landscape" | "network";
export type PlaygroundSettings = { descent: DescentSettings; training: TrainingSettings };
export type News = { descent: DescentNews; rounds: number; right: number };

const COLUMNS = 92;
const ROWS = 58;
const CHANGE_TIME = 1500;
const TILE = 11;
/** How many of its latest steps a dot leaves behind it. */
const TRAIL = 24;
const RIPPLE_TIME = 1900;
const PIECES = 2090;
/** How often the numbers in the network change, and how long one round of work may take. */
const NUMBERS_TIME = 90;
const WORK_TIME = 4;
const LONGEST_TRAINING = 6000;
/** A slow device skips pictures, so that the dots still walk at the right speed. */
const LONGEST_FRAME = 250;

/** One small mark. In the landscape it is a block of ground, in the network it is a number. */
type Mark = {
  /** Its place on the map. */
  x: number;
  y: number;
  height: number;
  shade: number;
  /** How much of the light from the sun reaches it, from 0 to 1. */
  lit: number;
  /** A random number from 0 to 1, so that the marks don't all move at the same time. */
  noise: number;
};

/** A place on the screen in the network, and how bright it is there. */
type Seat = { x: number; y: number; size: number; light: number };

/**
 * Keeps the playground on a canvas until stop() is called. It knows nothing about React.
 * The landscape and the network are drawn with the same marks, which fly from one to the other.
 */
export function showPlayground(
  canvas: HTMLCanvasElement,
  /** The canvas for the universe, behind the other one. */
  backdrop: HTMLCanvasElement,
  settings: PlaygroundSettings,
  tell: (news: News) => void,
  /** The star, the ship and the Earth are doors. The page writes their names and decides what a click does. */
  doors: { place: (places: DoorPlace[]) => void; point: (name: DoorName | null) => void; choose: (name: DoorName) => void },
) {
  const brush = canvas.getContext("2d")!;
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let clock = 0;
  const glow = createGlow();
  /** How strongly the sun shines in this frame. */
  let shine = 0.5;
  /** Where the visitor's hand is on the canvas. */
  let hand: Point | null = null;
  /** When the latest dots reached the goal. Each one sends a ring of light over the ground. */
  let ripples: number[] = [];
  const descent = createDescent(settings.descent, () => {
    if (!ripples.length || clock - ripples[ripples.length - 1] > 1100) {
      ripples.push(clock);
      glow.flash(clock, 0.35);
      cosmos?.erupt();
    }
  });
  let network = createNetwork(settings.training.neurons);
  const marks = createMarks();
  let seats: Seat[] = [];
  /** All numbers of the network on a hidden canvas. Copying it is much quicker than drawing them. */
  const numbers = document.createElement("canvas");
  let numbersTime = -Infinity;

  let width = 0;
  let height = 0;
  let stamp: ReturnType<typeof createGlyphs>;
  let frame = 0;
  let lastTime = 0;
  let lastNews = 0;
  /** From here, the lowest valley is in the back and the hills roll down towards it. */
  let base = 2.2;
  let turn = base;
  const dot = createBall("#ffffff", "#fff6e6", "#e8b878");
  const dotGlow = createGlowBall("#ffd9a0");
  /** Pieces of the sun, spread over a round disc. In a change they become the goal of the network. */
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const [far, angle] = [Math.sqrt((i + 0.5) / PIECES), i * 2.39996];
    return { x: far * Math.cos(angle), y: far * Math.sin(angle), noise: Math.random() };
  });
  let sunToGoal: string[] = [];
  let litNear: string[] = [];
  let litFar: string[] = [];
  let isPaused = false;
  let isVisible = true;
  /** The universe behind this picture. It loads later, and some browsers can't show it. */
  let cosmos: Cosmos | null = null;

  // How far we have come from the landscape (0) to the network (1).
  let progress = 0;
  let goal: number | null = null;

  // ---- The landscape ----

  function createMarks(): Mark[] {
    const list: Mark[] = [];
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const x = ((column + 0.5) / COLUMNS - 0.5) * 2.9;
        const y = ((row + 0.5) / ROWS - 0.5) * 2.9;
        list.push({ x, y, height: 0, shade: 0, lit: 0, noise: Math.random() });
      }
    }
    return list.filter(({ x, y }) => Math.hypot(x, y) < 1.4);
  }

  function shapeGround() {
    const { hills } = settings.descent;
    for (const mark of marks) Object.assign(mark, groundAt(mark.x, mark.y, hills, descent.lowest));
    cosmos?.shapeGround(hills, descent.lowest);
  }

  /** From a place on the map to a place on the screen. */
  const toScreen = (x: number, y: number, up: number) => toStage({ width, height }, turn, x, y, up);

  /** The place on the map that is closest to a place on the screen. */
  function toMap(screenX: number, screenY: number): Point {
    let best: Point = { x: 9, y: 9 };
    let shortest = 40;
    for (const mark of marks) {
      const seen = toScreen(mark.x, mark.y, mark.height);
      const distance = Math.hypot(seen.x - screenX, seen.y - screenY);
      if (distance < shortest) [shortest, best] = [distance, mark];
    }
    return best;
  }

  const onGround = ({ x, y }: Point, above = 0) =>
    toScreen(x, y, heightAt(x, y, settings.descent.hills) + above);

  function drawRunners(style: Colours, strength: number) {
    const radius = Math.max(3.4, height / 125);
    const shown = descent.runners.filter(({ age }) => age > 0);
    brush.lineJoin = brush.lineCap = "round";

    for (const runner of shown) {
      const { trail } = runner.walker;
      // The trail catches up when the dot has come to rest. Without motion we show the whole way.
      const length = isCalm
        ? trail.length
        : Math.round(TRAIL * Math.max(0, 1 - runner.rested / 700));
      const end = trail.length - (runner.isDone ? 0 : 2);
      const steps = trail.slice(Math.max(0, end - length), Math.max(0, end));
      const now = placeOf(runner);
      const places = [...steps, now].map((at) => onGround(at));
      // A dot that only circles in a valley gets a weak trail, so that the trails don't tangle.
      const start = steps[0] ?? now;
      const isGoing = Math.min(1, Math.hypot(now.x - start.x, now.y - start.y) / 0.3) ** 2;
      const visible = strengthOf(runner) * strength * isGoing;
      // The trail gets thinner and weaker backwards: a white line inside a soft blue one.
      drawTrail(places, radius * 1.5, style.letter, 0.28 * visible);
      drawTrail(places, radius * 0.4, style.bright, 0.95 * visible);
    }

    for (const runner of shown) {
      if (runner.walker.state === "lost") continue;
      const at = placeOf(runner);
      // A new dot falls from above and lands softly.
      const fall = Math.max(0, 1 - runner.age / FALL_TIME);
      const ground = onGround(at);
      const { x, y } = onGround(at, 0.6 * fall * fall);
      const size = radius * (runner.isYours ? 1.55 : 1) * (ground.zoom / toScreen(0, 0, 0).zoom);
      const visible = strengthOf(runner) * strength;
      brush.globalAlpha = 0.75 * visible;
      dotGlow(brush, x, y - size * 0.4, size * 3.4);
      brush.globalAlpha = visible;
      dot(brush, x, y - size * 0.4, size);
    }
    brush.globalAlpha = 1;
  }

  function drawTrail(places: Point[], thickness: number, colour: string, strength: number) {
    const pieces = 6;
    const last = places.length - 1;
    brush.strokeStyle = colour;
    for (let piece = 0; piece < pieces; piece++) {
      const from = Math.floor((piece / pieces) * last);
      const to = Math.floor(((piece + 1) / pieces) * last);
      if (to <= from) continue;
      const share = (piece + 1) / pieces;
      brush.globalAlpha = strength * share * share;
      brush.lineWidth = thickness * (0.35 + 0.65 * share);
      brush.beginPath();
      brush.moveTo(places[from].x, places[from].y);
      for (let i = from + 1; i <= to; i++) brush.lineTo(places[i].x, places[i].y);
      brush.stroke();
    }
  }

  /** The sun floats above the lowest place. */
  function placeSun() {
    const { x, y } = onGround(descent.lowest, LAMP_HEIGHT);
    return { x, y, radius: Math.min(height * 0.215, width * 0.2), strength: Math.max(0, 1 - progress * 6) };
  }

  /** The universe draws a much better sun behind this picture. This one is for browsers without 3D. */
  function drawSun() {
    const { x, y, radius, strength } = placeSun();
    if (!strength) return;
    if (cosmos) {
      // The sun covers the dots behind it, so we cut a hole here to see it.
      brush.globalCompositeOperation = "destination-out";
      brush.globalAlpha = strength;
      brush.beginPath();
      brush.arc(x, y, radius, 0, 7);
      brush.fill();
      brush.globalCompositeOperation = "source-over";
    } else {
      const reach = radius * (2.2 + 0.5 * shine);
      const light = brush.createRadialGradient(x, y, 0, x, y, reach);
      const edge = radius / reach;
      const stops = [[0, colours.sunHot], [edge * 0.6, colours.sunBright], [edge * 0.97, colours.sun], [edge, `${colours.sun}80`], [edge * 1.35, `${colours.sun}30`], [1, `${colours.sun}00`]] as const;
      for (const [place, colour] of stops) light.addColorStop(place, colour);
      brush.globalAlpha = strength;
      brush.fillStyle = light;
      brush.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    brush.globalAlpha = 1;
  }

  /** During a change, pieces of the sun fly down, turn red, and become the picture that the network should learn. */
  function drawPieces(out: Box) {
    const sun = placeSun();
    const cells = findGoalCells(out);
    brush.globalAlpha = Math.min(1, progress * 6);
    for (const { x, y, noise } of pieces) {
      const late = Math.min(1, Math.max(0, progress * 1.7 - noise * 0.55));
      const share = late * late * (3 - 2 * late);
      const cell = cells[Math.floor(noise * 9973) % cells.length];
      const swing = Math.sin(share * Math.PI) * sun.radius * (noise - 0.5) * 2.4;
      const [fromX, fromY] = [sun.x + x * sun.radius, sun.y + y * sun.radius];
      const size = sun.radius * 0.042 * (1 - share) + cell.size * share;
      brush.fillStyle = pickTone(sunToGoal, share);
      brush.fillRect(fromX + (cell.x - fromX) * share + swing - size / 2, fromY + (cell.y - fromY) * share + swing * x - size / 2, size, size);
    }
    brush.globalAlpha = 1;
  }

  /** Soft light in the air around something. */
  function drawHalo(x: number, y: number, radius: number, strength: number) {
    const light = brush.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, colours.goalBright);
    light.addColorStop(0.3, `${colours.goalBright}a8`);
    light.addColorStop(0.62, `${colours.goalBright}38`);
    light.addColorStop(1, `${colours.goalBright}00`);
    brush.globalAlpha = 0.6 * strength;
    brush.fillStyle = light;
    brush.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    brush.globalAlpha = 1;
  }

  /** How close the visitor's hand is to the sun, from 0 to 1. */
  function findCloseness(): number {
    if (!hand) return 0;
    const middle = onGround(descent.lowest, LAMP_HEIGHT);
    const reach = Math.min(height * 0.5, width * 0.5);
    return Math.exp(-(((hand.x - middle.x) ** 2 + (hand.y - middle.y) ** 2) / reach ** 2));
  }

  /** Fine lines of light that follow the ground around the lowest place. */
  function drawGoalLines(strength: number) {
    const { lowest } = descent;
    const drawLine = (distance: number, visible: number, thickness: number) => {
      brush.globalAlpha = visible * strength;
      brush.lineWidth = thickness;
      brush.beginPath();
      for (let i = 0; i <= 96; i++) {
        const angle = (i / 96) * Math.PI * 2;
        const at = { x: lowest.x + Math.cos(angle) * distance, y: lowest.y + Math.sin(angle) * distance };
        // Outside the map there is no ground to draw on.
        const { x, y } = onGround(at, 0.012);
        if (i && Math.hypot(at.x, at.y) < 1.2) brush.lineTo(x, y);
        else brush.moveTo(x, y);
      }
      brush.stroke();
    };
    const thin = Math.max(1.2, height / 420);
    brush.strokeStyle = colours.sunBright;
    drawLine(0.05, 1, thin * 1.6);
    drawLine(0.12, 0.9, thin);
    for (const start of ripples) {
      const share = (clock - start) / RIPPLE_TIME;
      const far = 0.12 + 0.8 * (1 - (1 - share) ** 2);
      for (let i = 0; i < 3; i++) {
        if (far - i * 0.045 > 0.12) drawLine(far - i * 0.045, (1 - share) * (1 - i * 0.3), thin * 1.5);
      }
    }
    brush.globalAlpha = 1;
  }

  // ---- The network ----

  type Box = { x: number; y: number; size: number };

  function placeBoxes() {
    const { neurons } = settings.training;
    const space = Math.min(width * 0.94, height * 1.35);
    const left = (width - space) / 2;
    const out = space * 0.36;
    const middle = height * 0.5;
    const tallest = Math.min(height * 0.86, space * 0.9);
    const tile = Math.min(space * 0.105, (tallest / neurons) * 0.8);
    const column = (x: number, count: number): Box[] =>
      Array.from({ length: count }, (_, i) => ({
        x: left + x * space,
        y: middle + (i - (count - 1) / 2) * Math.min(tallest / neurons, tile * 1.7),
        size: tile,
      }));
    return {
      layers: [column(0.06, 2), column(0.26, neurons), column(0.46, neurons)],
      out: { x: left + space - out / 2, y: middle, size: out },
    };
  }

  /** Looks at what every neuron does, for every part of the picture. */
  function seatMarks(boxes: ReturnType<typeof placeBoxes>) {
    seats = [];
    const outSide = Math.min(46, Math.max(28, Math.round(boxes.out.size / 7)));
    const add = (box: Box, side: number, row: number, column: number, value: number) => {
      const size = box.size / side;
      seats.push({
        x: box.x + (column + 0.5) * size - box.size / 2,
        y: box.y + (row + 0.5) * size - box.size / 2,
        size: size * 1.12,
        light: (value + 1) / 2,
      });
    };
    const place = (i: number, side: number) => ((i + 0.5) / side) * 2 - 1;

    for (let row = 0; row < outSide; row++) {
      for (let column = 0; column < outSide; column++) {
        const value = run(network, place(column, outSide), place(row, outSide));
        add(boxes.out, outSide, row, column, value);
      }
    }
    for (let row = 0; row < TILE; row++) {
      for (let column = 0; column < TILE; column++) {
        const [x, y] = [place(column, TILE), place(row, TILE)];
        run(network, x, y);
        add(boxes.layers[0][0], TILE, row, column, x);
        add(boxes.layers[0][1], TILE, row, column, y);
        network.layers[0].values.forEach((v, i) => add(boxes.layers[1][i], TILE, row, column, v));
        network.layers[1].values.forEach((v, i) => add(boxes.layers[2][i], TILE, row, column, v));
      }
    }
  }

  /** A strong connection is a thick line, and signals run along it. */
  function drawConnections(boxes: ReturnType<typeof placeBoxes>, style: Colours, strength: number) {
    const targets = [boxes.layers[1], boxes.layers[2], [boxes.out]];
    network.layers.forEach(({ inputs, weights }, number) => {
      targets[number].forEach((to, neuron) => {
        for (let i = 0; i < inputs; i++) {
          const from = boxes.layers[number][i];
          const weight = weights[neuron * (inputs + 1) + i];
          const power = Math.min(1, Math.abs(weight) / 2.2);
          if (power < 0.04) continue;
          const [x1, y1] = [from.x + from.size * 0.56, from.y];
          const x2 = to.x - to.size * (number === 2 ? 0.51 : 0.56);
          const y2 = number === 2 ? to.y + (from.y - to.y) * 0.4 : to.y;
          const bend = (x2 - x1) * 0.5;
          brush.strokeStyle = weight > 0 ? style.bright : style.letter;
          brush.globalAlpha = (0.07 + 0.4 * power) * strength;
          brush.lineWidth = 0.6 + 2.4 * power;
          brush.beginPath();
          brush.moveTo(x1, y1);
          brush.bezierCurveTo(x1 + bend, y1, x2 - bend, y2, x2, y2);
          brush.stroke();

          const along = (clock / 1700 + neuron * 0.37 + i * 0.61) % 1;
          const back = 1 - along;
          const curve = (a: number, b: number, c: number, d: number) =>
            back ** 3 * a + 3 * back ** 2 * along * b + 3 * back * along ** 2 * c + along ** 3 * d;
          brush.globalAlpha = (0.25 + 0.75 * power) * strength;
          brush.fillStyle = style.bright;
          brush.beginPath();
          brush.arc(curve(x1, x1 + bend, x2 - bend, x2), curve(y1, y1, y2, y2), 0.9 + 1.9 * power, 0, 7);
          brush.fill();
        }
      });
    });
    brush.globalAlpha = 1;
  }

  /** Room for the picture that the network should learn, below its own attempt. */
  function placeGoal(out: Box): Box {
    const size = Math.max(0, Math.min(out.size * 0.42, (height - out.y - out.size / 2) * 0.78));
    return { x: out.x - out.size / 2, y: out.y + out.size / 2 + size * 0.16, size };
  }

  /** The small squares that make up the goal picture. */
  function findGoalCells(out: Box): Box[] {
    const side = 26;
    const isFilled = goals[settings.training.picture];
    const { x: left, y: top, size } = placeGoal(out);
    const cells: Box[] = [];
    for (let row = 0; row < side; row++) {
      for (let column = 0; column < side; column++) {
        const [x, y] = [(column + 0.5) / side, (row + 0.5) / side];
        if (!isFilled(x * 2 - 1, y * 2 - 1)) continue;
        cells.push({ x: left + x * size, y: top + y * size, size: (size / side) * 0.8 });
      }
    }
    return cells;
  }

  /** The goal in red: small as a picture, and as an outline on top of what the network draws. */
  function drawGoal(out: Box, style: Colours, strength: number) {
    const isFilled = goals[settings.training.picture];
    const { x: left, y: top, size } = placeGoal(out);
    drawHalo(left + size / 2, top + size / 2, size * 0.95, shine * strength * 0.7);
    brush.fillStyle = style.goalBright;
    brush.globalAlpha = strength;
    for (const cell of findGoalCells(out)) {
      brush.fillRect(cell.x - cell.size / 2, cell.y - cell.size / 2, cell.size, cell.size);
    }
    brush.fillStyle = style.goalHot;
    brush.font = `600 ${Math.max(14, size * 0.14)}px ${style.sans}`;
    brush.textBaseline = "middle";
    brush.fillText("The goal", left + size * 1.12, top + size / 2);

    // A place is on the edge if its neighbour gives another answer.
    const fine = 90;
    const near = 2 / fine;
    const point = Math.max(1.6, out.size / 130);
    for (let row = 0; row < fine; row++) {
      for (let column = 0; column < fine; column++) {
        const [x, y] = [(column + 0.5) * near - 1, (row + 0.5) * near - 1];
        const here = isFilled(x, y);
        if (here === isFilled(x + near, y) && here === isFilled(x, y + near)) continue;
        brush.fillRect(out.x + (x * out.size) / 2 - point / 2, out.y + (y * out.size) / 2 - point / 2, point, point);
      }
    }
    brush.globalAlpha = 1;
  }

  // ---- Both together ----

  type Colours = Record<"block" | "far" | "goal" | "goalBright" | "goalHot" | "sun" | "sunBright" | "sunHot" | "letter" | "bright" | "ground" | "sans", string>;

  function readColours(): Colours {
    const style = getComputedStyle(canvas);
    return {
      block: style.getPropertyValue("--picture-letter"),
      far: style.getPropertyValue("--picture-far"),
      goal: style.getPropertyValue("--picture-goal"),
      goalBright: style.getPropertyValue("--picture-goal-bright"),
      goalHot: style.getPropertyValue("--picture-goal-hot"),
      sun: style.getPropertyValue("--picture-sun").trim(),
      sunBright: style.getPropertyValue("--picture-sun-bright").trim(),
      sunHot: style.getPropertyValue("--picture-sun-hot").trim(),
      letter: style.getPropertyValue("--picture-letter"),
      bright: style.getPropertyValue("--picture-bright"),
      ground: style.getPropertyValue("--picture-ground"),
      sans: style.fontFamily,
    };
  }
  let colours: Colours;

  function measure() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const sharpness = Math.min(2, window.devicePixelRatio);
    canvas.width = width * sharpness;
    canvas.height = height * sharpness;
    brush.scale(sharpness, sharpness);
    numbers.width = canvas.width;
    numbers.height = canvas.height;
    numbers.getContext("2d")!.scale(sharpness, sharpness);
    numbersTime = -Infinity;
    colours = readColours();
    sunToGoal = createTones([colours.sunHot, colours.sun, colours.goalBright], 60);
    litNear = createTones([colours.block, colours.sun, colours.sunBright], 60);
    litFar = createTones([colours.far, colours.sun, colours.sunBright], 60);
    const mono = getComputedStyle(canvas).getPropertyValue("--font-geist-mono") || "monospace";
    stamp = createGlyphs(mono, colours.letter, colours.bright, sharpness);
  }

  function writeNumbers() {
    const pen = numbers.getContext("2d")!;
    pen.clearRect(0, 0, width, height);
    for (const { x, y, size, light } of seats) stamp(pen, light, x, y, size);
  }

  function drawMarks() {
    // The universe has its own landscape, with many more lights.
    if (cosmos && progress === 0) return;
    const isMoving = progress > 0 && progress < 1;
    brush.fillStyle = colours.block;
    if (progress === 1) {
      brush.drawImage(numbers, 0, 0, width, height);
      return;
    }
    const cell = 2.9 / COLUMNS;
    // The marks take over from the landscape in the universe.
    brush.globalAlpha = cosmos ? Math.min(1, progress * 6) : 1;
    marks.forEach((mark, i) => {
      const { x, y, zoom } = toScreen(mark.x, mark.y, mark.height);
      const fade = Math.min(1, Math.max(0, (1.4 - Math.hypot(mark.x, mark.y)) * 3.2));
      const size = cell * zoom * Math.sqrt(mark.shade) * fade;
      if (!isMoving) {
        brush.fillStyle = pickTone(mark.height > 0.22 ? litFar : litNear, mark.lit * shine * 1.05);
        brush.fillRect(x - size / 2, y - (size * 1.25) / 2, size, size * 1.25);
        return;
      }
      // Some leave early and some leave late. More marks than seats? Then the rest fade away.
      const late = Math.min(1, Math.max(0, progress * 1.6 - mark.noise * 0.6));
      const share = late * late * (3 - 2 * late);
      const seat = seats[(i * 7919) % marks.length];
      const swing = Math.sin(share * Math.PI) * (mark.noise - 0.5) * width * 0.3;
      const toX = (seat?.x ?? width / 2) - x;
      const toY = (seat?.y ?? height / 2) - y;
      const [nowX, nowY] = [x + toX * share + swing, y + toY * share - swing * 0.4];
      if (share > 0.5) {
        if (seat) stamp(brush, seat.light, nowX, nowY, seat.size);
      } else {
        brush.fillStyle = colours.block;
        const small = size * 0.6;
        brush.fillRect(nowX - small / 2, nowY - small / 2, small, small);
      }
    });
    brush.globalAlpha = 1;
  }

  /** Dark glass behind the numbers, so that the stars don't mix with them. */
  function drawGlass({ layers, out }: ReturnType<typeof placeBoxes>, strength: number) {
    brush.fillStyle = colours.ground;
    brush.globalAlpha = 0.78 * strength;
    for (const { x, y, size } of [...layers.flat(), out]) {
      brush.beginPath();
      brush.roundRect(x - size / 2 - 3, y - size / 2 - 3, size + 6, size + 6, 5);
      brush.fill();
    }
    brush.globalAlpha = 1;
  }

  function learn(milliseconds: number) {
    if (network.rounds > LONGEST_TRAINING) return;
    // The first rounds go slowly, because that is when most happens.
    const speed = network.rounds < 200 ? 0.12 : 0.35;
    const rounds = Math.max(1, Math.round(Math.min(40, milliseconds) * speed));
    // A slow phone does fewer rounds, so that the page still reacts.
    const end = performance.now() + WORK_TIME;
    for (let i = 0; i < rounds && performance.now() < end; i++) train(network, settings.training);
  }

  const tellNews = () =>
    tell({
      descent: descent.news(),
      rounds: network.rounds,
      right: progress > 0 ? shareRight(network, settings.training.picture) : 0,
    });

  function draw(time: number) {
    frame = 0;
    if (!width || !height) return;
    const passed = lastTime ? Math.min(LONGEST_FRAME, time - lastTime) : 16;
    lastTime = time;

    if (goal !== null && progress !== goal) {
      const step = passed / CHANGE_TIME;
      progress = goal > progress ? Math.min(goal, progress + step) : Math.max(goal, progress - step);
      numbersTime = -Infinity;
    }
    if (!isPaused && !isCalm) {
      clock += passed;
      glow.move(clock, passed, findCloseness());
      shine = glow.strengthAt(clock);
      // A still sky does not turn, so the landscape in front of it can't turn either.
      if (!cosmos?.isStill) turn = base + 0.3 * Math.sin(clock * 0.00007);
      if (progress < 1) descent.move(passed);
      if (progress > 0) learn(passed);
    }

    ripples = ripples.filter((start) => clock - start < RIPPLE_TIME);
    const waves = ripples.map((start) => (clock - start) / RIPPLE_TIME);
    cosmos?.draw({ clock, progress, turn, shine, waves, sun: placeSun() });
    doors.place(findDoors());

    brush.clearRect(0, 0, width, height);
    const boxes = progress > 0 ? placeBoxes() : null;
    if (boxes) {
      if (progress < 1 || isCalm || time - numbersTime > NUMBERS_TIME) {
        numbersTime = time;
        seatMarks(boxes);
        if (progress === 1) writeNumbers();
      }
      const strength = Math.max(0, progress * 2.5 - 1.5);
      drawConnections(boxes, colours, strength);
      drawGlass(boxes, strength);
    }
    drawMarks();
    if (progress < 0.25) drawGoalLines(1 - progress * 4);
    if (boxes) drawGoal(boxes.out, colours, Math.max(0, progress * 5 - 4));
    if (progress < 0.4) drawRunners(colours, 1 - progress * 2.5);
    if (progress < 1) drawSun();
    if (boxes && progress < 1) drawPieces(boxes.out);

    if (time - lastNews > 400 || isCalm) {
      lastNews = time;
      tellNews();
    }
    if ((!isPaused && !isCalm) || progress !== goal || cosmos?.isMoving()) requestDraw();
    else lastTime = 0;
  }

  // However often something changes, draw at most once per screen update.
  function requestDraw() {
    if (isVisible) frame ||= requestAnimationFrame(draw);
  }

  /** Without motion we show the end result at once. */
  function finishIfCalm() {
    numbersTime = -Infinity;
    if (!isCalm) return;
    descent.finish();
    while (network.rounds < 1500) train(network, settings.training);
  }

  // ---- The visitor's hand ----

  /** The star follows the landscape, and the others hang in the sky. All places are on the backdrop. */
  function findDoors(): DoorPlace[] {
    const { x, y, radius, strength } = placeSun();
    const { left, top } = findBox();
    const others = cosmos?.getPlaces().map((door) => ({ ...door, strength })) ?? [];
    return [{ name: "star" as const, x: x + left, y: y + top, radius, strength }, ...others];
  }
  /** The door at a place on this canvas. */
  function findDoorAt(at: Point) {
    if (progress > 0) return null;
    const { left, top } = findBox();
    return findDoors().find(({ x, y, radius }) => Math.hypot(at.x + left - x, at.y + top - y) < Math.max(radius * 1.08, 30))?.name ?? null;
  }
  let pointedAt: DoorName | null = null;
  function pointAt(name: DoorName | null) {
    requestDraw();
    if (name === pointedAt) return;
    pointedAt = name;
    canvas.style.cursor = name ? "pointer" : "";
    doors.point(name);
  }

  let isDragging = false;
  let pressed: { x: number; y: number; turn: number; hasMoved: boolean } | null = null;

  function followHand(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    hand = { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function onDown(event: PointerEvent) {
    followHand(event);
    pressed = { x: event.clientX, y: event.clientY, turn: base, hasMoved: false };
  }

  function onMove(event: PointerEvent) {
    followHand(event);
    if (!pressed && event.pointerType === "mouse") pointAt(event.target === canvas && hand ? findDoorAt(hand) : null);
    if (!pressed) return;
    const across = event.clientX - pressed.x;
    const before = base;
    if (Math.abs(across) > 6) pressed.hasMoved = isDragging = true;
    if (isDragging && !cosmos?.isStill) {
      base = pressed.turn + across * 0.006;
      turn += base - before;
    }
    requestDraw();
  }

  function onUp(event: PointerEvent) {
    // A finger that has left the screen is not close to anything.
    if (event.pointerType !== "mouse") hand = null;
    if (pressed && !pressed.hasMoved && event.target === canvas && progress === 0) {
      const box = canvas.getBoundingClientRect();
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      glow.flash(clock, 1);
      const door = findDoorAt({ x, y });
      if (door) doors.choose(door);
      // Anywhere else, a click drops a dot.
      else descent.dropAt(toMap(x, y));
      finishIfCalm();
      requestDraw();
    }
    onCancel();
  }

  function onCancel() {
    pressed = null;
    isDragging = false;
  }

  function onLeave() {
    hand = null;
    pointAt(null);
    onCancel();
  }

  const resizing = new ResizeObserver(() => {
    measure();
    cosmos?.fit(findBox());
    requestDraw();
  });
  /** Where this canvas is on the page, for the universe behind it. */
  function findBox(): Frame {
    const [own, behind] = [canvas.getBoundingClientRect(), backdrop.getBoundingClientRect()];
    return { left: own.left - behind.left, top: own.top - behind.top, width, height };
  }

  // On a phone the settings can be on the screen without the picture. The numbers next to them have to go on.
  const seen = new Set<Element>();
  const watching = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) seen.add(target);
      else seen.delete(target);
    }
    isVisible = seen.size > 0;
    lastTime = 0;
    requestDraw();
  });
  shapeGround();
  finishIfCalm();
  resizing.observe(canvas);
  resizing.observe(backdrop);
  watching.observe(canvas);
  if (canvas.nextElementSibling) watching.observe(canvas.nextElementSibling);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onLeave);
  document.documentElement.addEventListener("pointerleave", onLeave);

  return {
    /** From now on, this picture and the universe are drawn together. */
    addCosmos(next: Cosmos) {
      cosmos = next;
      cosmos.fit(findBox());
      shapeGround();
      requestDraw();
    },
    /** Draws again, because something in the universe has changed. */
    refresh: requestDraw,
    /** The first call shows the view at once. Later calls fly to it. */
    showView(view: View) {
      const isFirst = goal === null;
      goal = view === "network" ? 1 : 0;
      if (isFirst || isCalm) progress = goal;
      else if (goal === 1) network = createNetwork(settings.training.neurons);
      requestDraw();
    },
    change(next: PlaygroundSettings) {
      const before = settings;
      settings = next;
      if (next.descent !== before.descent) {
        descent.change(next.descent);
        shapeGround();
        glow.flash(clock, 0.8);
      }
      if (next.training !== before.training) {
        // A new step size works on the network we have. Another shape needs a new start.
        const isNew =
          isCalm ||
          next.training.neurons !== before.training.neurons ||
          next.training.picture !== before.training.picture;
        if (isNew) network = createNetwork(next.training.neurons);
        else network.rounds = Math.min(network.rounds, 1500);
      }
      finishIfCalm();
      requestDraw();
    },
    startOver() {
      descent.change(settings.descent);
      network = createNetwork(settings.training.neurons);
      finishIfCalm();
      requestDraw();
    },
    pause(next: boolean) {
      isPaused = next;
      lastTime = 0;
      // The text is a little behind the picture. When everything stops, both must say the same.
      if (next) tellNews();
      requestDraw();
    },
    stop() {
      isVisible = false;
      cosmos?.stop();
      cancelAnimationFrame(frame);
      resizing.disconnect();
      watching.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onLeave);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    },
  };
}
