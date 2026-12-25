import type { SideName } from "@/components/side";
import { gridFor, toCells, type Cell, type Paint } from "./word-cells";

const LENS_RADIUS = 105;
const FLIP_TIME = 1100; // milliseconds

/**
 * Keeps a word picture on a canvas until stop() is called.
 * This file knows nothing about React. It only knows how to draw.
 */
export function showWordPicture(canvas: HTMLCanvasElement, paint: Paint, text: string) {
  const brush = canvas.getContext("2d")!;
  let cells: Cell[] = [];
  let grid = gridFor(0, 0);
  let pointer: { x: number; y: number } | null = null;
  let frame = 0;
  let stopped = false;

  // How far the flip has come: 0 is the surface and 1 is underneath.
  let progress = 0;
  let goal: number | null = null;
  let lastTime = 0;

  function measure() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    cells = [];
    if (!width || !height) return;

    // More pixels on sharp screens, but never more than double.
    const sharpness = Math.min(2, window.devicePixelRatio);
    canvas.width = width * sharpness;
    canvas.height = height * sharpness;
    brush.scale(sharpness, sharpness);

    // Paint the picture very small: one pixel for each letter.
    grid = gridFor(width, height);
    const small = document.createElement("canvas");
    small.width = grid.columns;
    small.height = grid.rows;
    const smallBrush = small.getContext("2d", { willReadFrequently: true })!;
    const unit = height / 1000;
    smallBrush.scale(unit / grid.cellWidth, unit / grid.cellHeight);
    smallBrush.translate(width / unit / 2, 0);
    paint(smallBrush, width / unit);
    cells = toCells(smallBrush.getImageData(0, 0, grid.columns, grid.rows).data, grid, text);
  }

  function moveFlip(time: number) {
    if (goal === null || progress === goal) return;
    // A slow frame counts as 40 ms at most, so that the flip never jumps.
    const step = Math.min(40, lastTime ? time - lastTime : 16) / FLIP_TIME;
    progress = goal > progress ? Math.min(goal, progress + step) : Math.max(goal, progress - step);
    lastTime = progress === goal ? 0 : time;
  }

  function draw(time: number) {
    frame = 0;
    moveFlip(time);

    const style = getComputedStyle(canvas);
    const block = style.getPropertyValue("--picture-block");
    const lens = style.getPropertyValue("--picture-lens");
    const letter = style.getPropertyValue("--picture-letter");
    const bright = style.getPropertyValue("--picture-bright");
    const { cellWidth, cellHeight } = grid;
    const height = canvas.clientHeight;
    brush.clearRect(0, 0, canvas.clientWidth, height);
    brush.font = `500 ${cellHeight * 0.98}px ${style.fontFamily}`;
    brush.textBaseline = "top";

    for (const cell of cells) {
      const { x, y, darkness } = cell;
      // The flip runs from top to bottom, with an uneven edge.
      const isFlipped = progress > (y / height) * 0.7 + cell.noise * 0.3;
      if (isFlipped) {
        brush.fillStyle = darkness > 0.9 ? bright : letter;
        brush.globalAlpha =
          darkness < 0.56 ? 0.1 + 0.5 * darkness : Math.min(1, 0.3 + 0.75 * darkness);
        brush.fillText(cell.letter, x, y);
      } else if (progress === 0 && pointer && isInLens(cell, pointer)) {
        brush.fillStyle = lens;
        brush.globalAlpha = 0.45 + 0.55 * darkness;
        brush.fillText(cell.letter, x, y);
      } else {
        // The darker the place, the bigger the block.
        const size = Math.sqrt(darkness);
        brush.fillStyle = block;
        brush.globalAlpha = 1;
        brush.fillRect(
          x + (cellWidth * (1 - size)) / 2,
          y + (cellHeight * (1 - size)) / 2,
          cellWidth * size,
          cellHeight * size,
        );
      }
    }
    brush.globalAlpha = 1;
    if (goal !== null && progress !== goal) requestDraw();
  }

  // However often something changes, draw at most once per screen update.
  function requestDraw() {
    if (!stopped) frame ||= requestAnimationFrame(draw);
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
    requestDraw();
  }

  function onLeave() {
    pointer = null;
    requestDraw();
  }

  const observer = new ResizeObserver(() => {
    measure();
    requestDraw();
  });
  observer.observe(canvas);
  document.fonts.ready.then(requestDraw);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerleave", onLeave);

  return {
    /** The first call shows the side at once. Later calls flip to it. */
    showSide(side: SideName) {
      const isFirst = goal === null;
      goal = side === "underneath" ? 1 : 0;
      const wantsLessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (isFirst || wantsLessMotion) progress = goal;
      requestDraw();
    },
    stop() {
      stopped = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    },
  };
}

function isInLens(cell: Cell, pointer: { x: number; y: number }) {
  const distance = Math.hypot(cell.x - pointer.x, cell.y - pointer.y);
  return distance < LENS_RADIUS * (0.85 + 0.25 * cell.noise);
}
