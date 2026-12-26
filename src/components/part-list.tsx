"use client";

import Link from "next/link";
import type { SystemView } from "@/content/stage";
import { tell } from "@/ship/news";

/** Step 6, under the hull: every part of the ship, with a way back to the step where it was built. */
export function PartList({ view }: { view: SystemView }) {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="border-t-[1.5px] border-ink">
        {view.parts.map(({ name, job, stage }) => (
          <li
            key={name}
            className="flex items-center justify-between gap-4 border-b-[1.5px] border-ink py-1.5"
            onPointerEnter={() => tell({ kind: "point", step: stage })}
            onPointerLeave={() => tell({ kind: "point", step: null })}
          >
            <span>
              <strong>{name}</strong> {job}
            </span>
            <Link
              href={`/mission/${stage}`}
              className="flex min-h-11 shrink-0 items-center underline underline-offset-4 outline-offset-2 focus-visible:outline-3"
            >
              Step {stage}
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="text-xl font-medium">{view.shortcomingsTitle}</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        {view.shortcomings.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </div>
  );
}
