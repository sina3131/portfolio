import type { Metadata } from "next";
import Link from "next/link";
import { ActionDownload, ActionLink } from "@/components/action";
import { linkedIn } from "@/content/ending";
import { cv, shortVersion } from "@/content/short-version";

export const metadata: Metadata = {
  title: shortVersion.title,
  description: shortVersion.description,
};

export default function ShortVersion() {
  return (
    <div className="flex flex-col items-start gap-5 lg:py-10">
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
      <h2 className="mt-2 font-semibold">{shortVersion.lineTitle}</h2>
      <ul className="flex flex-col gap-3">
        {shortVersion.line.map(({ when, where, what }) => (
          <li key={when} className="grid grid-cols-[7.5rem_1fr] gap-x-3">
            <span>{when}</span>
            <span>
              <strong>{where}</strong>
              <br />
              {what}
            </span>
          </li>
        ))}
      </ul>
      <p>{shortVersion.languages}</p>
      <h2 className="mt-2 font-semibold">{shortVersion.toolsTitle}</h2>
      <p>{shortVersion.tools}</p>
      <h2 className="mt-2 font-semibold">{shortVersion.problemsTitle}</h2>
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
      <div className="mt-2 flex flex-wrap gap-3">
        <ActionLink href="/scene/1" look="strong">
          {shortVersion.toStory}
        </ActionLink>
        <ActionLink href="/linkedin-assist">{shortVersion.toProject}</ActionLink>
        <ActionDownload file={cv}>{shortVersion.toCv}</ActionDownload>
        <ActionLink href={linkedIn}>{shortVersion.toLinkedIn}</ActionLink>
      </div>
    </div>
  );
}
