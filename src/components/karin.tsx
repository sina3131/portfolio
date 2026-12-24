"use client";

import { karinsQuestions, paintKarin } from "@/pictures/karin";
import type { SideName } from "./side";
import { WordPicture } from "./word-picture";

export function Karin({ side, className }: { side: SideName; className?: string }) {
  return <WordPicture paint={paintKarin} text={karinsQuestions} side={side} className={className} />;
}
