"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { AboutView } from "./about-view";
import { ShipView } from "./ship-view";

/**
 * The part that stays while the visitor moves through the site: the top row and the window into
 * space. The address decides what the window shows, so there is only one place to look.
 */
export function StoryFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  /** The front page brings its own universe. */
  const isDoor = pathname === "/" || pathname === "/underneath";
  /** The short version has its own too, and uses the whole screen. */
  const isShort = pathname === "/short";
  const isAbout = pathname.startsWith("/about");

  // After a move, the keyboard and the screen reader continue from the new text.
  const mainRef = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="relative isolate flex min-h-svh flex-col px-4 sm:px-16">
      <header className="relative z-20 -mx-1 flex flex-wrap items-center justify-between pt-3 text-[14px] sm:-mx-2 sm:text-[17px] lg:pointer-events-none">
        <TopLink href="/">
          <span className="font-semibold">Alisina Faramarzi</span>
        </TopLink>
        <nav aria-label="Main" className="flex">
          <TopLink href="/short">Experience</TopLink>
          <TopLink href="/about">About</TopLink>
          <TopLink href="/linkedin-assist">Project</TopLink>
          <TopLink href="/ask">Ask</TopLink>
        </nav>
      </header>
      {isAbout && <AboutView />}
      {!isDoor && !isShort && !isAbout && <ShipView />}
      <main
        ref={mainRef}
        tabIndex={-1}
        className={`py-6 outline-none ${isShort ? "lg:py-0" : "lg:my-auto lg:w-[38%] lg:max-w-lg"} ${isDoor || isShort ? "" : "relative lg:z-10"}`}
      >
        {children}
      </main>
    </div>
  );
}

function TopLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="pointer-events-auto flex min-h-11 items-center px-1 underline-offset-4 sm:px-2 outline-offset-2 hover:underline focus-visible:outline-3"
    >
      {children}
    </Link>
  );
}
