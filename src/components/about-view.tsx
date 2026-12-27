"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { onPoint } from "@/about/pointing";
import type { AboutView as View } from "@/about/show-about";
import { chapters, findChapter } from "@/content/about";

const findThing = (pathname: string) => findChapter(pathname.split("/")[2])?.thing ?? null;

/**
 * The window into space on the pages about Alisina. It is a second way to the same links that stand
 * beside it, so screen readers and keyboards don't need it.
 */
export function AboutView() {
  const pathname = usePathname();
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const view = useRef<View | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  const getThing = useEffectEvent(() => findThing(pathname));
  const choose = useEffectEvent((thing: string) => router.push(`/about/${chapters.find((chapter) => chapter.thing === thing)!.id}`));

  useEffect(() => {
    let isGone = false;
    // The 3D code is big, so it comes after the page itself.
    import("@/about/show-about")
      .then(({ showAbout }) => {
        if (isGone) return;
        return showAbout(canvasRef.current!, {
          thing: getThing(),
          findLabel: (thing) => labels.current.get(thing) ?? null,
          choose: (thing) => choose(thing),
        });
      })
      .then((made) => {
        if (isGone || !made) return made?.stop();
        view.current = made;
        made.go(getThing());
        setState("ready");
      })
      // Some browsers have no 3D. The text works without it.
      .catch(() => setState("none"));
    const stopListening = onPoint((thing) => view.current?.pointAt(thing));
    return () => {
      isGone = true;
      stopListening();
      view.current?.stop();
      view.current = null;
    };
  }, []);

  useEffect(() => view.current?.go(findThing(pathname)), [pathname]);

  if (state === "none") return null;
  return (
    <div className="about-window ship-window sticky top-0 z-10 -mx-4 h-[46svh] overflow-hidden bg-ground sm:-mx-16 lg:fixed lg:inset-0 lg:z-0 lg:mx-0 lg:h-auto">
      <canvas
        ref={canvasRef}
        aria-hidden
        data-about={state}
        className={`h-full w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing motion-reduce:transition-none ${state === "ready" ? "" : "opacity-0"}`}
      />
      {chapters.map(({ thing, title }) => (
        <span
          key={thing}
          aria-hidden
          ref={(element) => {
            if (element) labels.current.set(thing, element);
            else labels.current.delete(thing);
          }}
          className="door-name pointer-events-none hidden lg:block"
        >
          {title}
        </span>
      ))}
      <div className="about-shade pointer-events-none absolute inset-0 hidden lg:block" />
    </div>
  );
}
