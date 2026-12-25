"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { allTools, companies, experience, findCompany } from "@/content/experience";
import type { Level, SpaceView } from "@/space/show-space";
import { GuideHand } from "./guide-hand";

const LEAVE_TIME = 900;
const spaceCompanies = companies.map((company) => ({ ...company, tools: allTools(company) }));

type Props = {
  level: Level;
  /** True when the line is one part of a longer page. */
  isEmbedded?: boolean;
};

/**
 * The 3D space, and the names in it. The names are ordinary links in an ordinary list. If the 3D
 * can't start, the list stays, and everything still works.
 */
export function Space({ level, isEmbedded = false }: Props) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const view = useRef<SpaceView | null>(null);
  const [is3D, setIs3D] = useState(false);
  const [leaving, setLeaving] = useState<{ x: number; y: number } | null>(null);

  /** From the page to the space: first the dark opens around the company, then the address changes. */
  function leaveTo(company: string) {
    const box = labels.current.get(company)?.getBoundingClientRect();
    view.current?.leaveTo(company);
    setLeaving({ x: box ? box.x + box.width / 2 : innerWidth / 2, y: box ? box.y - 60 : innerHeight / 2 });
    setTimeout(() => router.push(`/experience/${company}`), LEAVE_TIME);
  }

  const canFly = () => isEmbedded && is3D && !matchMedia("(prefers-reduced-motion: reduce)").matches;

  const choose = useEffectEvent((address: string) => {
    if (leaving) return;
    if (canFly()) leaveTo(address);
    else router.push(`/experience/${address}`);
  });
  const getLevel = useEffectEvent(() => level);

  useEffect(() => {
    const canvas = canvasRef.current!;
    let isGone = false;
    // The 3D code is big, so it is only loaded where it is needed, and after the page itself.
    import("@/space/show-space")
      .then(({ showSpace }) => {
        if (isGone) return;
        const style = getComputedStyle(canvas);
        view.current = showSpace(canvas, {
          companies: spaceCompanies,
          level: getLevel(),
          isEmbedded,
          colours: {
            mark: style.getPropertyValue(isEmbedded ? "--picture-block" : "--picture-letter").trim(),
            hot: style.getPropertyValue(isEmbedded ? "--picture-goal" : "--picture-goal-hot").trim(),
            ground: style.getPropertyValue("--ground").trim(),
            isDark: !isEmbedded,
          },
          findLabel: (address) => labels.current.get(address) ?? null,
          hand: handRef.current!,
          choose: (address) => choose(address),
        });
        setIs3D(true);
      })
      // Some browsers have no 3D. Then the list is enough.
      .catch(() => setIs3D(false));
    return () => {
      isGone = true;
      view.current?.stop();
      view.current = null;
    };
  }, [isEmbedded]);

  useEffect(() => {
    view.current?.go({ company: level.company, project: level.project });
  }, [level.company, level.project]);

  const company = findCompany(level.company);
  const names = company
    ? company.projects.map(({ id, title, short }) => ({ address: `${company.id}/${id}`, name: title, more: short, when: "" }))
    : companies.map(({ id, name, when, role }) => ({ address: id, name, more: role, when }));

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing ${isEmbedded ? "touch-pan-y" : "touch-none"}`}
      />
      {!level.project && (
        <nav aria-label={company ? experience.chooseProject : experience.chooseCompany}>
          <ul className={is3D ? "" : "space-list"}>
            {names.map(({ address, name, more, when }) => (
              <li
                key={address}
                ref={(element) => {
                  if (element) labels.current.set(address, element);
                  else labels.current.delete(address);
                }}
                className={is3D ? "absolute top-0 left-0 origin-top opacity-0" : ""}
              >
                <Link
                  href={`/experience/${address}`}
                  onClick={(event) => {
                    if (!canFly() || event.metaKey || event.ctrlKey || event.shiftKey) return;
                    event.preventDefault();
                    if (!leaving) leaveTo(address);
                  }}
                  onPointerEnter={() => view.current?.pointAt(address)}
                  onPointerLeave={() => view.current?.pointAt(null)}
                  onFocus={(event) => event.target.matches(":focus-visible") && view.current?.pointAt(address, true)}
                  onBlur={() => view.current?.pointAt(null)}
                  className="space-label group"
                >
                  <span className="font-semibold text-balance underline-offset-4 group-hover:underline">
                    {name}{" "}
                    <span aria-hidden className="space-go">
                      →
                    </span>
                  </span>
                  <span className={`text-[14px] leading-snug text-balance ${company ? "hidden sm:inline" : ""}`}>
                    {more}
                    {when && <br />}
                    {when}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <GuideHand ref={handRef} />
      {leaving && (
        <div
          data-side="underneath"
          className="space-door fixed inset-0 z-50 bg-ground"
          style={{ "--x": `${leaving.x}px`, "--y": `${leaving.y}px` } as React.CSSProperties}
        />
      )}
    </div>
  );
}
