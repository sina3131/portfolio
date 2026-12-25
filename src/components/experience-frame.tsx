"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { experience, findCompany } from "@/content/experience";
import { Side } from "./side";
import { Space } from "./space";

/**
 * The dark room around the 3D space. It stays while the visitor moves between the levels, so the
 * camera can fly. The address says where we are: /experience/company/project.
 */
export function ExperienceFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [, , companyId, project] = pathname.split("/");
  const company = findCompany(companyId);

  /** One level up. */
  const back = project
    ? { href: `/experience/${companyId}`, label: company?.name ?? "" }
    : companyId
      ? { href: "/experience", label: experience.toCompanies }
      : { href: "/short", label: experience.toShort };

  const mainRef = useRef<HTMLElement>(null);
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
    mainRef.current?.scrollTo(0, 0);
  }, [pathname]);

  const goBack = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") router.push(back.href);
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => goBack(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Side name="underneath">
      <div className="relative h-svh overflow-hidden">
        <Space level={{ company: companyId, project }} />
        <header className="pointer-events-none relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-10 sm:pt-5">
          <nav aria-label="Back" className="flex flex-wrap items-center gap-2">
            <BackLink href={back.href} isStrong>
              <span aria-hidden>←</span> {back.label}
            </BackLink>
            {project && <BackLink href="/experience">{experience.toCompanies}</BackLink>}
          </nav>
          <BackLink href="/">{experience.toFrontPage}</BackLink>
        </header>
        <main
          ref={mainRef}
          tabIndex={-1}
          className={
            project
              ? "space-panel absolute inset-x-0 bottom-0 z-10 h-[60svh] overflow-y-auto overscroll-contain px-4 pt-10 pb-8 outline-none sm:px-10 lg:inset-y-0 lg:right-0 lg:left-auto lg:h-auto lg:w-[46%] lg:pt-24 lg:pr-16 lg:pl-10"
              : "space-text pointer-events-none relative z-10 px-4 pt-4 outline-none sm:px-10 lg:max-w-md lg:pt-8"
          }
        >
          {children}
        </main>
      </div>
    </Side>
  );
}

function BackLink({ href, isStrong, children }: { href: string; isStrong?: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-full border-[1.5px] border-ink px-3 text-[14px] sm:px-4 sm:text-[16px] font-medium outline-offset-3 outline-ink hover:underline focus-visible:outline-3 ${isStrong ? "bg-ink text-ground" : "bg-ground/70"}`}
    >
      {children}
    </Link>
  );
}
