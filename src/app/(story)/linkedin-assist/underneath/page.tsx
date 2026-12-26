import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { FollowComment } from "@/components/demos/follow-comment";
import { TeachProfile } from "@/components/demos/teach-profile";
import { linkedInAssist } from "@/content/linkedin-assist";

const { underneath } = linkedInAssist;

export const metadata: Metadata = {
  title: `${linkedInAssist.name}, from the inside`,
  description: underneath.description,
};

export default function LinkedInAssistUnderneath() {
  return (
    <div className="flex flex-col items-start gap-7">
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        {underneath.title}
      </h1>
      <FollowComment />
      <TeachProfile />
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">{underneath.decisionsTitle}</h2>
        {underneath.decisions.map(({ choice, cost }) => (
          <p key={choice}>
            <strong>{choice}</strong> {cost}
          </p>
        ))}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-medium">{underneath.openTitle}</h2>
        <ul className="flex list-disc flex-col gap-2 pl-6">
          {underneath.open.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      </section>
      <p>{underneath.builtWith}</p>
      <ActionLink href="/linkedin-assist" look="strong">
        Close the robot
      </ActionLink>
    </div>
  );
}
