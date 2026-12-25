import { createDescent, type DescentNews } from "./descent";
import { createGlyphs } from "./glyphs";
import { goals } from "./goals";
import { heightAt, slopeAt, type DescentSettings, type Point } from "./landscape";
import { createNetwork, run, shareRight, train, type TrainingSettings } from "./network";

export type View = "landscape" | "network";
export type PlaygroundSettings = { descent: DescentSettings; training: TrainingSettings };
export type News = { descent: DescentNews; rounds: number; right: number };

const COLUMNS = 92;
const ROWS = 58;
const CHANGE_TIME = 1500;
const TILE = 11;
const PITCH = 0.92;
/** How often the numbers in the network change, and how long one round of work may take. */
const NUMBERS_TIME = 90;
const WORK_TIME = 4;
const LONGEST_TRAINING = 6000;

/** One small mark. In the landscape it is a block of ground, in the network it is a number. */
type Mark = {
  /** Its place on the map. */
  x: number;
  y: number;
  height: number;
  shade: number;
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
  settings: PlaygroundSettings,
  tell: (news: News) => void,
) {
  const brush = canvas.getContext("2d")!;
  const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const descent = createDescent(settings.descent);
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
  let clock = 0;
  let turn = 0.5;
  let isPaused = false;
  let isVisible = true;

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
        list.push({ x, y, height: 0, shade: 0, noise: Math.random() });
      }
    }
    return list.filter(({ x, y }) => Math.hypot(x, y) < 1.4);
  }

  function shapeGround() {
    const { hills } = settings.descent;
    for (const mark of marks) {
      mark.height = heightAt(mark.x, mark.y, hills);
      const slope = slopeAt(mark.x, mark.y, hills);
      // Light falls in from one side, and deep places are darker.
      const light = 0.42 - 0.24 * slope.x + 0.2 * slope.y;
      mark.shade = Math.min(1, Math.max(0.1, 1 - light - 0.3 * mark.height));
    }
  }

  /** From a place on the map to a place on the screen. */
  function toScreen(x: number, y: number, up: number) {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const across = x * cos - y * sin;
    const away = x * sin + y * cos;
    const depth = 3.6 + away * Math.cos(PITCH) - up * 0.55 * Math.sin(PITCH);
    const zoom = (Math.min(width * 0.78, height * 1.2) * 1.62) / depth;
    return {
      x: width / 2 + across * zoom,
      y: height * 0.52 - (away * Math.sin(PITCH) + up * 0.55 * Math.cos(PITCH)) * zoom,
      zoom,
    };
  }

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

  function drawWalkers(style: Colours, strength: number) {
    const { hills } = settings.descent;
    const { between, walkers } = descent;
    brush.lineJoin = brush.lineCap = "round";
    for (const { trail, state } of walkers) {
      const places = trail.map(({ x, y }) => toScreen(x, y, heightAt(x, y, hills) + 0.03));
      const last = places.length - 1;
      if (last > 0 && state === "walking") {
        const before = places[last - 1];
        const end = places[last];
        places[last] = {
          x: before.x + (end.x - before.x) * between,
          y: before.y + (end.y - before.y) * between,
          zoom: end.zoom,
        };
      }
      // The whole way as a thin line, and the latest steps as a thick one.
      brush.strokeStyle = style.walker;
      const line = Math.max(1.2, height / 560);
      drawLine(places, line, 0.45 * strength);
      drawLine(places.slice(-9), line * 2.2, strength);
    }
    // The dots come last, with a light edge, so that you can count them where they meet.
    for (const { trail, state } of walkers) {
      if (state === "lost") continue;
      const last = trail[trail.length - 1];
      const before = state === "walking" ? (trail[trail.length - 2] ?? last) : last;
      const mapX = before.x + (last.x - before.x) * between;
      const mapY = before.y + (last.y - before.y) * between;
      const { x, y } = toScreen(mapX, mapY, heightAt(mapX, mapY, hills) + 0.03);
      brush.globalAlpha = strength;
      brush.beginPath();
      brush.arc(x, y, Math.max(3.6, height / 135), 0, 7);
      brush.fillStyle = style.walker;
      brush.fill();
      brush.strokeStyle = style.edge;
      brush.lineWidth = 1.5;
      brush.stroke();
    }
    brush.globalAlpha = 1;
  }

  function drawLine(places: Point[], thickness: number, strength: number) {
    brush.globalAlpha = strength;
    brush.lineWidth = thickness;
    brush.beginPath();
    places.forEach(({ x, y }, i) => (i ? brush.lineTo(x, y) : brush.moveTo(x, y)));
    brush.stroke();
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

  /** The picture that the network should learn, small, below its own attempt. */
  function drawGoal(out: Box, style: Colours, strength: number) {
    const side = 22;
    const size = Math.min(out.size * 0.3, (height - out.y - out.size / 2) * 0.72);
    if (size < 24) return;
    const [left, top] = [out.x - out.size / 2, out.y + out.size / 2 + size * 0.22];
    brush.fillStyle = style.letter;
    brush.globalAlpha = 0.9 * strength;
    for (let row = 0; row < side; row++) {
      for (let column = 0; column < side; column++) {
        const [x, y] = [((column + 0.5) / side) * 2 - 1, ((row + 0.5) / side) * 2 - 1];
        if (!goals[settings.training.picture](x, y)) continue;
        brush.fillRect(left + (column / side) * size, top + (row / side) * size, size / side - 0.4, size / side - 0.4);
      }
    }
    brush.font = `500 ${Math.max(13, size * 0.17)}px ${style.sans}`;
    brush.textBaseline = "middle";
    brush.fillText("The goal", left + size * 1.15, top + size / 2);
    brush.globalAlpha = 1;
  }

  // ---- Both together ----

  type Colours = Record<"block" | "walker" | "edge" | "letter" | "bright" | "sans", string>;

  function readColours(): Colours {
    const style = getComputedStyle(canvas);
    return {
      block: style.getPropertyValue("--picture-block"),
      walker: style.getPropertyValue("--picture-walker"),
      edge: style.getPropertyValue("--picture-edge"),
      letter: style.getPropertyValue("--picture-letter"),
      bright: style.getPropertyValue("--picture-bright"),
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
    const mono = getComputedStyle(canvas).getPropertyValue("--font-geist-mono") || "monospace";
    stamp = createGlyphs(mono, colours.letter, colours.bright, sharpness);
  }

  function writeNumbers() {
    const pen = numbers.getContext("2d")!;
    pen.clearRect(0, 0, width, height);
    for (const { x, y, size, light } of seats) stamp(pen, light, x, y, size);
  }

  function drawMarks() {
    const isMoving = progress > 0 && progress < 1;
    brush.fillStyle = colours.block;
    if (progress === 1) {
      brush.drawImage(numbers, 0, 0, width, height);
      return;
    }
    const cell = 2.9 / COLUMNS;
    marks.forEach((mark, i) => {
      const { x, y, zoom } = toScreen(mark.x, mark.y, mark.height);
      const fade = Math.min(1, Math.max(0, (1.4 - Math.hypot(mark.x, mark.y)) * 3.2));
      const size = cell * zoom * Math.sqrt(mark.shade) * fade;
      if (!isMoving) {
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
      } else brush.fillRect(nowX - size / 2, nowY - size / 2, size, size);
    });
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

  function draw(time: number) {
    frame = 0;
    if (!width || !height) return;
    const passed = lastTime ? Math.min(50, time - lastTime) : 16;
    lastTime = time;

    if (goal !== null && progress !== goal) {
      const step = passed / CHANGE_TIME;
      progress = goal > progress ? Math.min(goal, progress + step) : Math.max(goal, progress - step);
      numbersTime = -Infinity;
    }
    if (!isPaused && !isCalm) {
      clock += passed;
      if (!isDragging) turn += passed * 0.00005;
      if (progress < 1) descent.move(passed);
      if (progress > 0) learn(passed);
    }

    brush.clearRect(0, 0, width, height);
    if (progress > 0) {
      const boxes = placeBoxes();
      if (progress < 1 || isCalm || time - numbersTime > NUMBERS_TIME) {
        numbersTime = time;
        seatMarks(boxes);
        if (progress === 1) writeNumbers();
      }
      const strength = Math.max(0, progress * 2.5 - 1.5);
      drawConnections(boxes, colours, strength);
      drawGoal(boxes.out, colours, strength);
    }
    drawMarks();
    if (progress < 0.4) drawWalkers(colours, 1 - progress * 2.5);

    if (time - lastNews > 400 || isCalm) {
      lastNews = time;
      tell({
        descent: descent.news(),
        rounds: network.rounds,
        right: progress > 0 ? shareRight(network, settings.training.picture) : 0,
      });
    }
    if ((!isPaused && !isCalm) || progress !== goal) requestDraw();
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

  let isDragging = false;
  let pressed: { x: number; y: number; turn: number; hasMoved: boolean } | null = null;

  function onDown(event: PointerEvent) {
    pressed = { x: event.clientX, y: event.clientY, turn, hasMoved: false };
  }

  function onMove(event: PointerEvent) {
    if (!pressed) return;
    const across = event.clientX - pressed.x;
    if (Math.abs(across) > 6) pressed.hasMoved = isDragging = true;
    if (isDragging) turn = pressed.turn + across * 0.006;
    requestDraw();
  }

  function onUp(event: PointerEvent) {
    if (pressed && !pressed.hasMoved && event.target === canvas && progress === 0) {
      const box = canvas.getBoundingClientRect();
      descent.dropAt(toMap(event.clientX - box.left, event.clientY - box.top));
      finishIfCalm();
      requestDraw();
    }
    onCancel();
  }

  function onCancel() {
    pressed = null;
    isDragging = false;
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
  shapeGround();
  finishIfCalm();
  resizing.observe(canvas);
  watching.observe(canvas);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);

  return {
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
        shapeGround();
        descent.change(next.descent);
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
      requestDraw();
    },
    stop() {
      isVisible = false;
      cancelAnimationFrame(frame);
      resizing.disconnect();
      watching.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    },
  };
}
