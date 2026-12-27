import type { Metadata } from "next";
import Link from "next/link";
import { ActionDownload, ActionLink } from "@/components/action";
import { Space } from "@/components/space";
import { booking, gitHub } from "@/content/contact";
import { credits } from "@/content/credits";
import { companies } from "@/content/experience";
import { cv, shortVersion } from "@/content/short-version";

export const metadata: Metadata = {
  title: shortVersion.title,
  description: shortVersion.description,
};

export default function ShortVersion() {
  return (
    <>
      {/* The universe fills the first screen, and a little of the text below shows that there is more. */}
      <section aria-labelledby="line" className="relative -mx-4 sm:-mx-16 lg:h-[calc(100svh-4.5rem)] lg:min-h-[34rem]">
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
          {/* The whole story for somebody with one minute. The universe continues behind it. */}
          <dl className="space-text mt-4 grid gap-x-10 gap-y-2 text-[15px] sm:grid-cols-2 lg:mt-5 lg:max-w-5xl lg:text-[17px]">
            {shortVersion.facts.map(({ name, text }) => (
              <div key={name} className="grid grid-cols-[4.5rem_1fr]">
                <dt className="text-gold">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          {/* The space shows how it works. Only somebody who wants less motion gets the text. */}
          <p className="mt-2 hidden max-w-xl motion-reduce:block">{shortVersion.lineHint}</p>
        </div>
        {/* On a wide screen the universe starts at the top of the page, behind the menu. On a phone it needs its own place. */}
        <div className="space-window relative mt-2 h-[calc(100svh-6rem)] min-h-[32rem] lg:absolute lg:inset-x-0 lg:-top-24 lg:bottom-0 lg:mt-0 lg:h-auto">
          <Space level={{}} isEmbedded />
        </div>
      </section>

      <section aria-labelledby="all" className="mt-10 lg:mt-16">
        <h2 id="all" className="text-xl font-medium tracking-tight">
          {shortVersion.allTitle}
        </h2>
        <p className="mt-2">{shortVersion.allText}</p>
        <div className="mt-6 grid gap-x-16 gap-y-8 lg:grid-cols-2">
          {companies.map(({ id, name, when, role, projects }) => (
            <div key={id} className={projects.length > 4 ? "lg:row-span-2" : ""}>
              <h3 className="border-b border-line pb-2">
                <span className="font-semibold">{name}</span>{" "}
                <span className="text-soft">
                  {role}, {when}
                </span>
              </h3>
              <ul>
                {projects.map((project) => (
                  <li key={project.id} className="border-b border-line">
                    <Link
                      href={`/experience/${id}/${project.id}`}
                      className="group block py-2.5 outline-offset-2 focus-visible:outline-3"
                    >
                      <span className="font-medium underline-offset-4 group-hover:underline">{project.title}</span>
                      <span className="block text-[15px] text-soft">
                        {project.short}
                        {project.isTeamWork && ` · ${shortVersion.teamWork}`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3 className="border-b border-line pb-2">
              <span className="font-semibold">{shortVersion.hackathon.title}</span>{" "}
              <span className="text-soft">{shortVersion.hackathon.when}</span>
            </h3>
            <p className="py-2.5">{shortVersion.hackathon.text}</p>
          </div>
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:my-16 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-medium tracking-tight">{shortVersion.toolsTitle}</h2>
          <p>{shortVersion.tools}</p>
                    <div className="mt-2 flex flex-wrap gap-3">
            <ActionLink href="/mission/1" look="strong">
              {shortVersion.toStory}
            </ActionLink>
            <ActionLink href="/about">{shortVersion.toAbout}</ActionLink>
            <ActionLink href="/linkedin-assist">{shortVersion.toProject}</ActionLink>
            <ActionLink href="/testing">{shortVersion.toTesting}</ActionLink>
            <ActionLink href="/built">{shortVersion.toBuilt}</ActionLink>
            <ActionLink href={gitHub}>{shortVersion.toCode}</ActionLink>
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
