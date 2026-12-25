import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { StoryFrame } from "@/components/story-frame";
import { site } from "@/content/site";

const { notFound } = site;

export const metadata: Metadata = { title: notFound.title };

export default function NotFound() {
  return (
    <StoryFrame>
      <div className="flex flex-col items-start gap-5">
        <h1 className="text-3xl leading-tight font-medium tracking-tight">{notFound.opening}</h1>
        <p>{notFound.text}</p>
        <div className="flex flex-wrap gap-3">
          <ActionLink href="/" look="strong">
            {notFound.toStart}
          </ActionLink>
          <ActionLink href="/short">{notFound.toShortVersion}</ActionLink>
        </div>
      </div>
    </StoryFrame>
  );
}
