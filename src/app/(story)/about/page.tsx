import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { ChapterLinks } from "@/components/chapter-links";
import { CvChoice } from "@/components/cv-choice";
import { about } from "@/content/about";
import { booking, linkedIn } from "@/content/contact";

export const metadata: Metadata = { title: about.title, description: about.description };

export default function About() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="title text-4xl sm:text-5xl xl:text-6xl">{about.opening}</h1>
      <p className="text-lg text-pretty">{about.text}</p>
      <ChapterLinks />
      <div className="mt-1 flex flex-wrap gap-3">
        <ActionLink href={booking.href} look="strong">
          {booking.label}
        </ActionLink>
        <CvChoice />
        <ActionLink href={linkedIn}>{about.toLinkedIn}</ActionLink>
      </div>
    </div>
  );
}
