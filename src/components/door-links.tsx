"use client";

import Link from "next/link";
import { door } from "@/content/door";
import { tellDoors } from "./door-signals";

/** The three ways into the site. The first one is what most visitors came for, so it looks like it. */
export function DoorLinks() {
  return (
    <nav aria-label="Where to go" className="flex flex-col items-start gap-5">
      {door.doors.map(({ name, href, label, more }) => (
        <Link
          key={name}
          href={href}
          onPointerEnter={() => tellDoors({ kind: "point", name })}
          onPointerLeave={() => tellDoors({ kind: "point", name: null })}
          onFocus={(event) => event.target.matches(":focus-visible") && tellDoors({ kind: "point", name })}
          onBlur={() => tellDoors({ kind: "point", name: null })}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            // The picture flies there. If there is no picture, it still opens the page.
            event.preventDefault();
            tellDoors({ kind: "enter", name });
          }}
          className={name === "star" ? "door-main group" : "door-side group"}
        >
          <span>
            {label}
            {more && <span className="door-more">{more}</span>}
          </span>
          <svg aria-hidden viewBox="0 0 24 24" className="door-arrow">
            <path d="M4 12h15m-6-6 6 6-6 6" />
          </svg>
        </Link>
      ))}
    </nav>
  );
}
