import Link from "next/link";
import { sceneList } from "@/content/scenes";

/** All six scenes, so that nobody has to follow the story from the start. */
export function SceneLinks({ current }: { current: number }) {
  return (
    <nav aria-label="Scenes" className="-ml-2 flex flex-wrap">
      {sceneList.map(({ number, name }) => (
        <Link
          key={number}
          href={`/scene/${number}`}
          aria-current={number === current ? "page" : undefined}
          className="flex min-h-11 items-center px-2 underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-3 aria-[current]:font-semibold aria-[current]:underline"
        >
          {name}
        </Link>
      ))}
    </nav>
  );
}
