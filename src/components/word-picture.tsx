"use client";

import { useEffect, useRef } from "react";
import { showWordPicture } from "@/pictures/show-word-picture";
import type { Paint } from "@/pictures/word-cells";
import type { SideName } from "./side";

type Props = { paint: Paint; text: string; side: SideName; className?: string };

/**
 * A picture made of small blocks on the surface, and of words underneath.
 * It is decoration: whatever matters must also be written as text on the page.
 */
export function WordPicture({ paint, text, side, className = "" }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pictureRef = useRef<ReturnType<typeof showWordPicture>>(null);

  // A new painting needs a new picture.
  useEffect(() => {
    if (!canvasRef.current) return;
    const picture = showWordPicture(canvasRef.current, paint, text);
    pictureRef.current = picture;
    return () => picture.stop();
  }, [paint, text]);

  // A new side only flips the picture we already have.
  useEffect(() => {
    pictureRef.current?.showSide(side);
  }, [paint, text, side]);

  return <canvas ref={canvasRef} aria-hidden className={`font-mono ${className}`} />;
}
