"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import land from "@/ship/land.webp";
import type { ShipWorld } from "@/ship/show-ship";

/**
 * The window into space: the ship, the robot or an astronaut, depending on the address.
 * It is decoration. Whatever matters must also be written as text on the page.
 */
export function ShipView() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useRef<ShipWorld | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "none">("loading");
  const getPathname = useEffectEvent(() => pathname);

  useEffect(() => {
    let isGone = false;
    // The 3D code is big, so it comes after the page itself.
    import("@/ship/show-ship")
      .then(({ showShip }) => {
        if (!isGone) return showShip(canvasRef.current!, { pathname: getPathname(), land: land.src });
      })
      .then((made) => {
        if (isGone || !made) return made?.stop();
        world.current = made;
        // The visitor may have gone on in the meantime.
        made.go(getPathname());
        setState("ready");
      })
      // Some browsers have no 3D. The text works without it.
      .catch(() => setState("none"));
    return () => {
      isGone = true;
      world.current?.stop();
      world.current = null;
    };
  }, []);

  useEffect(() => world.current?.go(pathname), [pathname]);

  if (state === "none") return null;
  return (
    <div className="ship-window sticky top-0 z-10 -mx-4 h-[36svh] bg-ground sm:-mx-16 lg:fixed lg:inset-0 lg:z-0 lg:mx-0 lg:h-auto">
      <canvas
        ref={canvasRef}
        aria-hidden
        data-ship={state}
        className={`h-full w-full cursor-grab touch-pan-y transition-opacity duration-1000 active:cursor-grabbing motion-reduce:transition-none ${state === "ready" ? "" : "opacity-0"}`}
      />
      <div className="ship-shade pointer-events-none absolute inset-0 hidden lg:block" />
    </div>
  );
}
