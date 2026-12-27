"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { door, landscape, network } from "@/content/door";
import type { DoorName, DoorPlace } from "@/cosmos/show-cosmos";
import type { DescentSettings } from "@/playground/landscape";
import type { TrainingSettings } from "@/playground/network";
import { showPlayground, type News, type View } from "@/playground/show-playground";
import { listenToDoors, tellDoors } from "./door-signals";
import { Options } from "./options";
import { Slider } from "./slider";

const firstDescent: DescentSettings = { step: 0.01, momentum: 0.88, hills: 0.6 };
const firstTraining: TrainingSettings = { step: 0.02, neurons: 6, picture: "heart" };
/** The page changes just before the flight ends, so that nobody waits for it. In milliseconds. */
const FLIGHT = 1000;
/** The names that float beside the things in the sky. The buttons say it in full. */
const names: Record<DoorName, string> = { star: "My experience", ship: "Build a starship", earth: "About Alisina" };

/**
 * The part of the front page that visitors play with. It stays when the address changes
 * between "/" and "/underneath", so the landscape can turn into the network.
 */
export function DoorPlayground() {
  const router = useRouter();
  const view: View = usePathname().endsWith("/underneath") ? "network" : "landscape";
  const [descent, setDescent] = useState(firstDescent);
  const [training, setTraining] = useState(firstTraining);
  const [isPaused, setIsPaused] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [news, setNews] = useState<News | null>(null);
  const [pointedAt, setPointedAt] = useState<DoorName | null>(null);
  const [leaving, setLeaving] = useState<{ name: DoorName; x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backdropRef = useRef<HTMLCanvasElement>(null);
  const [hasCosmos, setHasCosmos] = useState(false);
  const playgroundRef = useRef<ReturnType<typeof showPlayground>>(null);
  const cosmosRef = useRef<{ callFor: (name: DoorName | null) => void; diveInto: (name: DoorName) => void; isStill: boolean } | null>(null);
  const labels = useRef(new Map<DoorName, HTMLElement>());
  const places = useRef(new Map<DoorName, DoorPlace>());

  /** Every frame moves the names, so this does not go through React. */
  function placeLabels(list: DoorPlace[]) {
    for (const place of list) {
      places.current.set(place.name, place);
      const label = labels.current.get(place.name);
      if (!label) continue;
      const below = place.name === "star" ? place.radius * 1.12 + 10 : place.name === "earth" ? place.radius * 1.4 : place.radius * 0.9;
      label.style.transform = `translate(${place.x.toFixed(1)}px, ${(place.y + below).toFixed(1)}px) translateX(-50%)`;
      label.style.opacity = String(place.strength);
    }
  }

  const point = useEffectEvent((name: DoorName | null) => {
    if (leaving) return;
    setPointedAt(name);
    cosmosRef.current?.callFor(name);
    playgroundRef.current?.refresh();
  });

  const enter = useEffectEvent((name: DoorName) => {
    if (leaving) return;
    const { href } = door.doors.find((one) => one.name === name)!;
    const canFly = cosmosRef.current && !cosmosRef.current.isStill && view === "landscape" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const go = () => {
      window.scrollTo(0, 0);
      router.push(href);
    };
    if (!canFly) return go();
    router.prefetch(href);
    cosmosRef.current!.diveInto(name);
    const box = backdropRef.current!.getBoundingClientRect();
    const { x, y } = places.current.get(name)!;
    setLeaving({ name, x: x + box.left, y: y + box.top });
    setTimeout(go, FLIGHT);
  });

  useEffect(() => listenToDoors((signal) => (signal.kind === "point" ? point(signal.name) : enter(signal.name))), []);

  useEffect(() => {
    const settings = { descent: firstDescent, training: firstTraining };
    const playground = showPlayground(canvasRef.current!, backdropRef.current!, settings, setNews, {
      place: placeLabels,
      point: (name) => tellDoors({ kind: "point", name }),
      choose: (name) => tellDoors({ kind: "enter", name }),
    });
    playgroundRef.current = playground;

    let isGone = false;
    // The universe is big, so it loads after the page itself.
    import("@/cosmos/show-cosmos")
      .then(({ showCosmos }) => {
        if (isGone) return;
        const cosmos = showCosmos(backdropRef.current!, () => playground.refresh());
        cosmosRef.current = cosmos;
        playground.addCosmos(cosmos);
        setHasCosmos(true);
        return cosmos.bringShip();
      })
      // Some browsers have no 3D. Then the playground draws a simpler landscape.
      .catch(() => {});
    return () => {
      isGone = true;
      cosmosRef.current = null;
      playground.stop();
    };
  }, []);

  // The playground does the drawing. React only tells it what the visitor changed.
  useEffect(() => playgroundRef.current?.showView(view), [view]);
  useEffect(() => playgroundRef.current?.change({ descent, training }), [descent, training]);
  useEffect(() => playgroundRef.current?.pause(isPaused), [isPaused]);

  const isNetwork = view === "network";
  const hasSettings = isOpen || isNetwork;

  return (
    <>
      {/* Both canvases and the names measure from here. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 lg:fixed">
        <canvas
          ref={backdropRef}
          data-cosmos={hasCosmos ? "ready" : "loading"}
          className={`h-full w-full transition-opacity duration-1500 motion-reduce:transition-none ${hasCosmos ? "" : "opacity-0"}`}
        />
        <div className="door-shade absolute inset-0 hidden lg:block" />
      </div>
      <div className="contents lg:fixed lg:inset-y-0 lg:right-0 lg:flex lg:w-[62%] lg:flex-col lg:pt-16 lg:pb-6">
        <canvas
          ref={canvasRef}
          aria-hidden
          className="order-2 -mx-4 h-[44svh] w-screen cursor-grab touch-pan-y active:cursor-grabbing sm:-mx-16 lg:mx-0 lg:h-0 lg:w-full lg:grow"
        />
        <section aria-label={door.viewsLabel} className={`flex flex-col gap-4 lg:pr-16 lg:pl-8 ${isNetwork ? "order-2" : "order-5"}`}>
          {hasSettings && (
            <div className="door-panel">
              {isNetwork ? (
                <div className="grid items-end gap-x-8 gap-y-3 sm:grid-cols-[1fr_1fr_auto]">
                  <Slider label={network.neurons} value={training.neurons} min={2} max={8} whole onChange={(neurons) => setTraining({ ...training, neurons })} />
                  <Slider label={network.step} value={training.step} min={0.0005} max={0.3} multiplies onChange={(step) => setTraining({ ...training, step })} />
                  <Options question={network.picture} options={network.pictures} chosen={training.picture} onChoose={(picture) => setTraining({ ...training, picture })} />
                </div>
              ) : (
                <>
                  <p className="mb-3">{landscape.text}</p>
                  <div className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
                    <Slider label={landscape.step} value={descent.step} min={0.001} max={0.8} multiplies onChange={(step) => setDescent({ ...descent, step })} />
                    <Slider label={landscape.momentum} value={descent.momentum} min={0} max={0.97} onChange={(momentum) => setDescent({ ...descent, momentum })} />
                    <Slider label={landscape.hills} value={descent.hills} min={0} max={1} onChange={(hills) => setDescent({ ...descent, hills })} />
                  </div>
                </>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px]">
            <div className="flex rounded-full border border-line p-1">
              <ViewLink href="/" isCurrent={!isNetwork}>
                {door.views.landscape}
              </ViewLink>
              <ViewLink href="/underneath" isCurrent={isNetwork}>
                {door.views.network}
              </ViewLink>
            </div>
            <div className="-ml-2 flex sm:ml-0">
              {!isNetwork && (
                <TextButton onClick={() => setIsOpen(!isOpen)} isPressed={isOpen}>
                  {isOpen ? door.hideIt : door.tryIt}
                </TextButton>
              )}
              {hasSettings && <TextButton onClick={() => playgroundRef.current?.startOver()}>{door.startOver}</TextButton>}
              <TextButton onClick={() => setIsPaused(!isPaused)}>{isPaused ? door.play : door.pause}</TextButton>
            </div>
            <p className="min-h-[3em] basis-full text-soft tabular-nums sm:min-h-0">
              {news && (isNetwork ? network.news(news.rounds, news.right, training) : landscape.news(news.descent))}
            </p>
          </div>
        </section>
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden lg:fixed">
        {!isNetwork &&
          hasCosmos &&
          door.doors.map(({ name }) => (
            <span
              key={name}
              ref={(element) => {
                if (element) labels.current.set(name, element);
                else labels.current.delete(name);
              }}
              data-called={pointedAt === name || undefined}
              className={`door-name ${name === "star" ? "door-name-main" : ""}`}
            >
              {names[name]}
            </span>
          ))}
      </div>
      {leaving && <div className={`door-light ${leaving.name === "star" ? "door-light-star" : ""}`} style={{ "--x": `${leaving.x}px`, "--y": `${leaving.y}px` } as React.CSSProperties} />}
    </>
  );
}

/** A quiet button for the things that matter less than the choice next to them. */
function TextButton({ onClick, isPressed, children }: { onClick: () => void; isPressed?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={isPressed}
      className="min-h-11 cursor-pointer px-2 text-soft underline decoration-line underline-offset-4 outline-ink hover:text-ink hover:decoration-current focus-visible:outline-3"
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
      className="inline-flex min-h-9 items-center rounded-full px-4 text-soft outline-offset-3 outline-ink transition-colors hover:text-ink focus-visible:outline-3 aria-[current]:bg-ink/14 aria-[current]:text-ink"
    >
      {props.children}
    </Link>
  );
}
