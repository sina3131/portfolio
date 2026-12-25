"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { door, landscape, network } from "@/content/door";
import type { DescentSettings } from "@/playground/landscape";
import type { TrainingSettings } from "@/playground/network";
import { showPlayground, type News, type View } from "@/playground/show-playground";
import { Options } from "./options";
import { Slider } from "./slider";

const firstDescent: DescentSettings = { step: 0.01, momentum: 0.88, hills: 0.6 };
const firstTraining: TrainingSettings = { step: 0.02, neurons: 6, picture: "heart" };

/**
 * The part of the front page that visitors play with. It stays when the address changes
 * between "/" and "/underneath", so the landscape can turn into the network.
 */
export function DoorPlayground() {
  const view: View = usePathname().endsWith("/underneath") ? "network" : "landscape";
  const [descent, setDescent] = useState(firstDescent);
  const [training, setTraining] = useState(firstTraining);
  const [isPaused, setIsPaused] = useState(false);
  const [news, setNews] = useState<News | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backdropRef = useRef<HTMLCanvasElement>(null);
  const [hasCosmos, setHasCosmos] = useState(false);
  const playgroundRef = useRef<ReturnType<typeof showPlayground>>(null);

  useEffect(() => {
    const settings = { descent: firstDescent, training: firstTraining };
    const backdrop = backdropRef.current!;
    const playground = showPlayground(canvasRef.current!, backdrop, settings, setNews);
    playgroundRef.current = playground;

    let isGone = false;
    // The universe is big, so it loads after the page itself.
    import("@/cosmos/show-cosmos")
      .then(({ showCosmos }) => {
        if (isGone) return;
        const style = getComputedStyle(backdrop);
        const colour = (name: string) => style.getPropertyValue(name).trim();
        playground.addCosmos(showCosmos(backdrop, { ground: colour("--picture-ground"), hot: colour("--picture-sun-bright") }));
        setHasCosmos(true);
      })
      // Some browsers have no 3D. Then the playground draws a simpler landscape.
      .catch(() => {});
    return () => {
      isGone = true;
      playground.stop();
    };
  }, []);

  // The playground does the drawing. React only tells it what the visitor changed.
  useEffect(() => playgroundRef.current?.showView(view), [view]);
  useEffect(() => playgroundRef.current?.change({ descent, training }), [descent, training]);
  useEffect(() => playgroundRef.current?.pause(isPaused), [isPaused]);

  return (
    <>
      <canvas
        ref={backdropRef}
        aria-hidden
        data-cosmos={hasCosmos ? "ready" : "loading"}
        className={`pointer-events-none absolute inset-0 -z-10 h-full w-full transition-opacity duration-1000 motion-reduce:transition-none lg:fixed ${hasCosmos ? "" : "opacity-0"}`}
      />
      <div className="contents lg:fixed lg:inset-y-0 lg:right-0 lg:flex lg:w-[62%] lg:flex-col lg:pt-16 lg:pb-7">
        <canvas
          ref={canvasRef}
          aria-hidden
          className="order-2 -mx-4 h-[42svh] w-screen cursor-grab touch-pan-y active:cursor-grabbing sm:-mx-16 lg:mx-0 lg:h-0 lg:w-full lg:grow"
        />
        <section
          aria-label={door.viewsLabel}
          className="order-3 flex flex-col gap-4 lg:pt-4 lg:pr-16 lg:pl-8"
        >
          <div className="flex flex-wrap items-center gap-2">
            <ViewLink href="/" isCurrent={view === "landscape"}>
              {door.views.landscape}
            </ViewLink>
            <ViewLink href="/underneath" isCurrent={view === "network"}>
              {door.views.network}
            </ViewLink>
            <div className="ml-auto flex">
              <TextButton onClick={() => playgroundRef.current?.startOver()}>{door.startOver}</TextButton>
              <TextButton onClick={() => setIsPaused(!isPaused)}>
                {isPaused ? door.play : door.pause}
              </TextButton>
            </div>
          </div>

          {view === "landscape" ? (
            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
              <Slider
                label={landscape.step}
                value={descent.step}
                min={0.001}
                max={0.8}
                multiplies
                onChange={(step) => setDescent({ ...descent, step })}
              />
              <Slider
                label={landscape.momentum}
                value={descent.momentum}
                min={0}
                max={0.97}
                onChange={(momentum) => setDescent({ ...descent, momentum })}
              />
              <Slider
                label={landscape.hills}
                value={descent.hills}
                min={0}
                max={1}
                onChange={(hills) => setDescent({ ...descent, hills })}
              />
            </div>
          ) : (
            <div className="grid items-end gap-x-8 gap-y-3 sm:grid-cols-[1fr_1fr_auto]">
              <Slider
                label={network.neurons}
                value={training.neurons}
                min={2}
                max={8}
                whole
                onChange={(neurons) => setTraining({ ...training, neurons })}
              />
              <Slider
                label={network.step}
                value={training.step}
                min={0.0005}
                max={0.3}
                multiplies
                onChange={(step) => setTraining({ ...training, step })}
              />
              <Options
                question={network.picture}
                options={network.pictures}
                chosen={training.picture}
                onChoose={(picture) => setTraining({ ...training, picture })}
              />
            </div>
          )}

          <p className="min-h-[3em] font-medium tabular-nums lg:min-h-0">
            {news &&
              (view === "landscape"
                ? landscape.news(news.descent)
                : network.news(news.rounds, news.right, training))}
          </p>
        </section>
      </div>
    </>
  );
}

/** A quiet button for the things that matter less than the choice next to them. */
function TextButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 cursor-pointer px-2 font-medium underline underline-offset-4 outline-ink focus-visible:outline-3"
    >
      {children}
    </button>
  );
}

function ViewLink(props: { href: string; isCurrent: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={props.href}
      scroll={false}
      aria-current={props.isCurrent ? "page" : undefined}
      className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-ink px-4 py-2 font-medium underline-offset-4 outline-offset-3 outline-ink hover:underline focus-visible:outline-3 aria-[current]:bg-ink aria-[current]:text-ground"
    >
      {props.children}
    </Link>
  );
}
