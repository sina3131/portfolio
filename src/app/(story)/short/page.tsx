import type { Metadata } from "next";
import Link from "next/link";
import { ActionDownload, ActionLink } from "@/components/action";
import { Space } from "@/components/space";
import { linkedIn } from "@/content/ending";
import { cv, shortVersion } from "@/content/short-version";

export const metadata: Metadata = {
  title: shortVersion.title,
  description: shortVersion.description,
};

export default function ShortVersion() {
  return (
    <>
      <div className="flex flex-col items-start justify-center gap-5 lg:min-h-[calc(100svh-3.5rem)] lg:w-[38%] lg:max-w-lg lg:pb-14">
        <h1 className="text-2xl leading-tight font-medium tracking-tight text-balance xl:text-3xl">
          {shortVersion.opening}
        </h1>
        <h2 className="mt-2 font-semibold">{shortVersion.thingsTitle}</h2>
        <ol className="flex list-decimal flex-col gap-3 pl-5">
          {shortVersion.things.map(({ title, text }) => (
            <li key={title}>
              <strong>{title}</strong> {text}
            </li>
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap gap-3">
          <ActionDownload file={cv}>{shortVersion.toCv}</ActionDownload>
          <ActionLink href={linkedIn}>{shortVersion.toLinkedIn}</ActionLink>
        </div>
      </div>

      <section aria-labelledby="line" className="-mx-4 mt-10 sm:-mx-16 lg:mt-0">
        <div className="px-4 sm:px-16 lg:pt-14">
          <h2 id="line" className="text-2xl font-medium tracking-tight xl:text-3xl">
            {shortVersion.lineTitle}
          </h2>
          <p className="mt-2 max-w-xl">{shortVersion.lineHint}</p>
        </div>
        <div className="relative h-[92svh] lg:h-[78svh]">
          <Space level={{}} isEmbedded />
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:mb-16 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col gap-4">
          <h2 className="font-semibold">{shortVersion.toolsTitle}</h2>
          <p>{shortVersion.tools}</p>
          <p>{shortVersion.languages}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <ActionLink href="/scene/1" look="strong">
              {shortVersion.toStory}
            </ActionLink>
            <ActionLink href="/linkedin-assist">{shortVersion.toProject}</ActionLink>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="font-semibold">{shortVersion.problemsTitle}</h2>
          <p>{shortVersion.problemsHint}</p>
          <ul className="flex flex-col gap-3">
            {shortVersion.problems.map(({ text, scene }) => (
              <li key={scene}>
                <Link
                  href={`/scene/${scene}`}
                  className="font-medium underline underline-offset-4 outline-offset-2 focus-visible:outline-3"
                >
                  {text}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
