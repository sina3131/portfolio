import type { Metadata } from "next";
import Link from "next/link";
import { ActionDownload, ActionLink } from "@/components/action";
import { Space } from "@/components/space";
import { booking } from "@/content/contact";
import { credits } from "@/content/credits";
import { cv, shortVersion } from "@/content/short-version";

export const metadata: Metadata = {
  title: shortVersion.title,
  description: shortVersion.description,
};

export default function ShortVersion() {
  return (
    <>
      {/* The universe fills the first screen, and a little of the text below shows that there is more. */}
      <section aria-labelledby="line" className="relative -mx-4 h-[calc(100svh-4.5rem)] min-h-[34rem] sm:-mx-16">
        <div className="pointer-events-none relative z-10 px-4 sm:px-16 lg:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 id="line" className="text-2xl font-medium tracking-tight xl:text-3xl">
              {shortVersion.lineTitle}
            </h1>
            {/* Somebody in a hurry gets the CV or a call without scrolling. */}
            <div className="pointer-events-auto flex gap-3">
              <ActionDownload file={cv}>{shortVersion.toCvQuick}</ActionDownload>
              <ActionLink href={booking.href} look="strong">
                {booking.label}
              </ActionLink>
            </div>
          </div>
          {/* The space shows how it works. Only somebody who wants less motion gets the text. */}
          <p className="mt-2 hidden max-w-xl motion-reduce:block">{shortVersion.lineHint}</p>
        </div>
        {/* The universe starts at the top of the page, behind the menu. */}
        <div className="space-window absolute inset-x-0 -top-24 bottom-0">
          <Space level={{}} isEmbedded />
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:my-16 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-medium tracking-tight">{shortVersion.toolsTitle}</h2>
          <p>{shortVersion.tools}</p>
          <p>{shortVersion.languages}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <ActionLink href="/mission/1" look="strong">
              {shortVersion.toStory}
            </ActionLink>
            <ActionLink href="/about">{shortVersion.toAbout}</ActionLink>
            <ActionLink href="/linkedin-assist">{shortVersion.toProject}</ActionLink>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-medium tracking-tight">{shortVersion.problemsTitle}</h2>
          <p>{shortVersion.problemsHint}</p>
          <ul className="flex flex-col gap-3">
            {shortVersion.problems.map(({ text, step }) => (
              <li key={step}>
                <Link
                  href={`/mission/${step}`}
                  className="font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-3"
                >
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="pb-8 text-[15px]">
        <Link href="/credits" className="text-soft underline underline-offset-4 outline-offset-2 focus-visible:outline-3">
          {credits.link}
        </Link>
      </p>
    </>
  );
}
