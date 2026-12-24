"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { linkedIn } from "@/content/ending";
import { getPicture } from "@/pictures";
import { Portrait } from "./portrait";
import { Side } from "./side";
import { WordPicture } from "./word-picture";

/**
 * The part that stays while the visitor moves through the story: the top row and the picture.
 * The address decides which side we are on, so there is only one place to look.
 */
export function StoryFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const side = pathname.endsWith("/underneath") ? "underneath" : "surface";

  // After a move, the keyboard and the screen reader continue from the new text.
  const mainRef = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <Side name={side}>
      <div className="flex min-h-svh flex-col px-4 sm:px-16">
        <header className="relative z-10 -mx-2 flex flex-wrap items-center justify-between pt-3 lg:pointer-events-none">
          <TopLink href="/">
            <span className="font-semibold">Alisina Faramarzi</span>
          </TopLink>
          <nav aria-label="Main" className="flex gap-2">
            <TopLink href="/short">Short version</TopLink>
            <TopLink href={linkedIn}>LinkedIn</TopLink>
          </nav>
        </header>
        <div className="-mx-4 mt-2 h-[34svh] sm:-mx-16 lg:fixed lg:inset-y-0 lg:right-0 lg:mx-0 lg:mt-0 lg:h-auto lg:w-[58%]">
          {pathname === "/short" ? (
            <Portrait />
          ) : (
            <WordPicture {...getPicture(pathname)} side={side} className="block h-full w-full" />
          )}
        </div>
        <main ref={mainRef} tabIndex={-1} className="py-6 outline-none lg:my-auto lg:w-[38%] lg:max-w-lg">
          {children}
        </main>
      </div>
    </Side>
  );
}

function TopLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="pointer-events-auto flex min-h-11 items-center px-2 underline-offset-4 outline-offset-2 hover:underline focus-visible:outline-3"
    >
      {children}
    </Link>
  );
}
