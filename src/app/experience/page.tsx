import type { Metadata } from "next";
import { experience } from "@/content/experience";

export const metadata: Metadata = { title: experience.title, description: experience.description };

export default function Experience() {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-tight xl:text-3xl">{experience.opening}</h1>
      <p className="mt-2 text-balance">{experience.text}</p>
    </>
  );
}
