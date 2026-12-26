"use client";

import Link from "next/link";
import { stages } from "@/content/mission";
import { tell } from "@/ship/news";

/** The six steps, with where Alisina has done each of them. The part of the ship that belongs to a step lights up. */
export function SkillList() {
  const point = (step: number | null) => tell({ kind: "point", step });
  return (
    <ol className="flex flex-col gap-1">
      {stages.map(({ skill, proof, part }, i) => (
        <li
          key={skill.title}
          onPointerEnter={() => point(i + 1)}
          onPointerLeave={() => point(null)}
          onFocus={() => point(i + 1)}
          onBlur={() => point(null)}
          className="-mx-3 grid grid-cols-[2rem_1fr] gap-x-3 rounded-xl px-3 py-3 transition-colors hover:bg-ink/10"
        >
          <span className="grid size-8 place-items-center rounded-full border-[1.5px] border-ink font-semibold tabular-nums">{i + 1}</span>
          <div className="flex flex-col items-start">
            <h2 className="text-xl leading-tight font-medium text-white">{skill.title}</h2>
            <p className="mt-1">{skill.text}</p>
            <p className="mt-1.5">
              <strong>For real:</strong> {proof.text}
            </p>
            <div className="flex flex-wrap gap-x-5">
              <Go href={proof.href}>{proof.label}</Go>
              <Go href={`/mission/${i + 1}`}>{part}</Go>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Go({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex min-h-11 items-center underline underline-offset-4 outline-offset-2 hover:text-white focus-visible:outline-3">
      {children}
    </Link>
  );
}
