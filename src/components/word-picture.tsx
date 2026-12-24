"use client";

import { useEffect, useRef } from "react";
import { gridFor, toCells, type Cell, type Paint } from "@/pictures/word-cells";
import type { SideName } from "./side";

const LENS_RADIUS = 105;

type Props = { paint: Paint; text: string; side: SideName; className?: string };

/**
 * A picture made of small blocks on the surface, and of words underneath.
 * On the surface, the pointer shows the words behind the blocks.
 * It is decoration: whatever matters must also be written as text on the page.
 */
export function WordPicture({ paint, text, side, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const brush = canvas?.getContext("2d");
    if (!canvas || !brush) return;

    let cells: Cell[] = [];
    let grid = gridFor(0, 0);
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;

    function measure() {
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      cells = [];
      if (!width || !height) return;

      // More pixels on sharp screens, but never more than double.
      const sharpness = Math.min(2, window.devicePixelRatio);
      canvas!.width = width * sharpness;
      canvas!.height = height * sharpness;
      brush!.scale(sharpness, sharpness);

      // Paint the picture very small: one pixel for each letter.
      grid = gridFor(width, height);
      const small = document.createElement("canvas");
      small.width = grid.columns;
      small.height = grid.rows;
      const smallBrush = small.getContext("2d", { willReadFrequently: true });
      if (!smallBrush) return;
      const unit = height / 1000;
      smallBrush.scale(unit / grid.cellWidth, unit / grid.cellHeight);
      smallBrush.translate(width / unit / 2, 0);
      paint(smallBrush, width / unit);
      cells = toCells(smallBrush.getImageData(0, 0, grid.columns, grid.rows).data, grid, text);
    }

    function draw() {
      frame = 0;
      const style = getComputedStyle(canvas!);
      const letter = style.getPropertyValue("--letter");
      const bright = style.getPropertyValue("--letter-bright");
      const { cellWidth, cellHeight } = grid;
      brush!.clearRect(0, 0, canvas!.clientWidth, canvas!.clientHeight);
      brush!.font = `500 ${cellHeight * 0.98}px ${style.fontFamily}`;
      brush!.textBaseline = "top";

      for (const cell of cells) {
        const { x, y, darkness } = cell;
        if (side === "underneath") {
          brush!.fillStyle = darkness > 0.9 ? bright : letter;
          brush!.globalAlpha =
            darkness < 0.56 ? 0.1 + 0.5 * darkness : Math.min(1, 0.3 + 0.75 * darkness);
          brush!.fillText(cell.letter, x, y);
        } else if (pointer && isInLens(cell, pointer)) {
          brush!.fillStyle = letter;
          brush!.globalAlpha = 0.45 + 0.55 * darkness;
          brush!.fillText(cell.letter, x, y);
        } else {
          // The darker the place, the bigger the block.
          const size = Math.sqrt(darkness);
          brush!.fillStyle = style.color;
          brush!.globalAlpha = 1;
          brush!.fillRect(
            x + (cellWidth * (1 - size)) / 2,
            y + (cellHeight * (1 - size)) / 2,
            cellWidth * size,
            cellHeight * size,
          );
        }
      }
      brush!.globalAlpha = 1;
    }

    // However often something changes, draw at most once per screen update.
    const requestDraw = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
      requestDraw();
    };
    const onLeave = () => {
      pointer = null;
      requestDraw();
    };

    const observer = new ResizeObserver(() => {
      measure();
      requestDraw();
    });
    observer.observe(canvas);
    document.fonts.ready.then(requestDraw);
    if (side === "surface") {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      frame = -1; // Stops a late font from starting a new drawing.
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [paint, text, side]);

  return <canvas ref={canvasRef} aria-hidden className={`font-mono ${className}`} />;
}

function isInLens(cell: Cell, pointer: { x: number; y: number }) {
  const distance = Math.hypot(cell.x - pointer.x, cell.y - pointer.y);
  return distance < LENS_RADIUS * (0.85 + 0.25 * cell.noise);
}
