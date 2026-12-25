import type { Metadata } from "next";
import { SkyNow } from "@/components/sky-now";
import { experience } from "@/content/experience";

export const metadata: Metadata = { title: experience.title, description: experience.description };

export default function Experience() {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-tight xl:text-3xl">{experience.opening}</h1>
      <SkyNow />
      {/* The space shows how it works. Only somebody who wants less motion gets the text. */}
      <p className="mt-2 hidden text-balance motion-reduce:block">{experience.text}</p>
    </>
  );
}
