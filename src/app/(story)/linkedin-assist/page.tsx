import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { CheckComment } from "@/components/demos/check-comment";
import { linkedInAssist } from "@/content/linkedin-assist";

const { surface } = linkedInAssist;

export const metadata: Metadata = { title: surface.title, description: surface.description };

export default function LinkedInAssist() {
  return (
    <div className="flex flex-col items-start gap-5">
      <p className="font-semibold">{linkedInAssist.name}</p>
      <h1 className="text-2xl leading-tight font-medium tracking-tight text-balance xl:text-3xl">
        {surface.opening}
      </h1>
      {surface.text.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <p className="font-semibold">{surface.status}</p>
      <ActionLink href="/linkedin-assist/underneath" look="strong">
        Look inside the robot
      </ActionLink>
      <CheckComment />
    </div>
  );
}
