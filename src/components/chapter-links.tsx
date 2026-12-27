"use client";

import Link from "next/link";
import { pointAt } from "@/about/pointing";
import { about, chapters } from "@/content/about";

/** The same five things as in the sky, as a list. */
export function ChapterLinks() {
  return (
    <nav aria-label={about.chaptersLabel} className="w-full">
      <ul className="border-t border-line">
        {chapters.map(({ id, thing, title }) => (
          <li key={id}>
            <Link
              href={`/about/${id}`}
              onPointerEnter={() => pointAt(thing)}
              onPointerLeave={() => pointAt(null)}
              onFocus={(event) => event.target.matches(":focus-visible") && pointAt(thing)}
              onBlur={() => pointAt(null)}
              className="group flex min-h-12 items-center justify-between gap-4 border-b border-line text-lg font-medium outline-offset-2 transition-colors hover:text-gold focus-visible:outline-3"
            >
              {title}
              <svg aria-hidden viewBox="0 0 24 24" className="door-arrow scale-75 text-gold">
                <path d="M4 12h15m-6-6 6 6-6 6" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
