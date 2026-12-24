import type { Metadata } from "next";
import { ActionLink } from "@/components/action";

export const metadata: Metadata = {
  title: "Scene 1, underneath",
  description: "What happens when a customer asks something. The company’s search system is a person.",
};

export default function ArrivalUnderneath() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        What happens when a customer asks something
      </h1>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        <li>A customer asks how long a pallet can wait at the terminal for free.</li>
        <li>Staff search three folders.</li>
        <li>They find two documents with two different answers.</li>
        <li className="text-2xl font-semibold text-white">They ask Karin.</li>
        <li>The customer hears back tomorrow.</li>
      </ol>
      <p className="text-xl font-medium">The company’s search system is a person.</p>
      <p>
        <strong>Alisina’s note:</strong> “In sales I learned that the first thing people ask for is
        rarely the thing they need. It turned out to be the most useful thing I know about
        engineering.”
      </p>
      <ActionLink href="/scene/1" look="strong">
        Back to the surface
      </ActionLink>
    </div>
  );
}
