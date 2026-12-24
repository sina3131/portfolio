import Link from "next/link";
import type { SystemView } from "@/content/scene";

/** Scene 6, underneath: every part of the system, with a way back to its scene. */
export function SystemMap({ view }: { view: SystemView }) {
  return (
    <div className="flex w-full flex-col gap-5">
      <ul className="border-t-[1.5px] border-ink">
        {view.parts.map(({ name, job, scene }) => (
          <li key={name} className="flex items-center justify-between gap-4 border-b-[1.5px] border-ink py-1.5">
            <span>
              <strong>{name}</strong> {job}
            </span>
            <Link
              href={`/scene/${scene}`}
              className="flex min-h-11 shrink-0 items-center underline underline-offset-4 outline-offset-2 focus-visible:outline-3"
            >
              Scene {scene}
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
