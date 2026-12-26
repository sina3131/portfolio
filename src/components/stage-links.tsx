import Link from "next/link";
import { stageList } from "@/content/mission";

/** All six steps and the report, so that nobody has to follow the story from the start. */
export function StageLinks({ current }: { current: number | "report" }) {
  return (
    <nav aria-label="Steps of the mission" className="-ml-2 flex flex-wrap items-center">
      {stageList.map(({ number, name }) => (
        <StageLink key={number} href={`/mission/${number}`} isCurrent={number === current}>
          <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-ink font-semibold tabular-nums group-hover:bg-ink/20 group-aria-[current]:bg-ink group-aria-[current]:text-ground">
            {number}
          </span>
          {/* Everybody can hear the names, but there is only room to show one. */}
          <span className={`sr-only font-semibold ${number === current ? "sm:not-sr-only" : ""}`}>{name}</span>
        </StageLink>
      ))}
      <StageLink href="/mission/report" isCurrent={current === "report"}>
        <span className="rounded-full border-[1.5px] border-ink px-3 py-0.5 font-semibold group-hover:bg-ink/20 group-aria-[current]:bg-ink group-aria-[current]:text-ground">
          Report
        </span>
      </StageLink>
    </nav>
  );
}

function StageLink({ href, isCurrent, children }: { href: string; isCurrent: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={isCurrent ? "page" : undefined}
      className="group flex min-h-11 items-center gap-2 px-1.5 outline-offset-2 focus-visible:outline-3"
    >
      {children}
    </Link>
  );
}
