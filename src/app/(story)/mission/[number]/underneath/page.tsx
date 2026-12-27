import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { BreakSearch } from "@/components/demos/break-search";
import { FollowRoute } from "@/components/demos/follow-route";
import { RepairAssistant } from "@/components/demos/repair-assistant";
import { PartList } from "@/components/part-list";
import { StageLinks } from "@/components/stage-links";
import { Steps } from "@/components/steps";
import { getStage, stageList, stageNumbers } from "@/content/mission";
import { report } from "@/content/report";
import type { Stage } from "@/content/stage";

type Props = PageProps<"/mission/[number]/underneath">;

export const dynamicParams = false;
export const generateStaticParams = () => stageNumbers;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  const { name, underneath } = getStage(number);
  return { title: `${name}, under the hull`, description: underneath.description };
}

/** Under the hull: how it works, what it means in an ordinary company, and where Alisina has done it. */
export default async function UnderTheHull({ params }: Props) {
  const { number } = await params;
  const { underneath, proof } = getStage(number);
  const next = stageList[Number(number)];

  return (
    <div className="flex flex-col items-start gap-5">
      <StageLinks current={Number(number)} />
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">{underneath.title}</h1>
      <View view={underneath.view} />
      <section className="flex flex-col gap-1.5">
        <h2 className="font-semibold">Back on Earth</h2>
        <p>{underneath.onEarth}</p>
      </section>
      <section className="flex flex-col items-start gap-1.5 border-l border-gold/70 pl-4">
        <h2 className="font-semibold">Where I have done this</h2>
        <p>{proof.text}</p>
        <ActionLink href={proof.href}>{proof.label}</ActionLink>
      </section>
      <p>
        <strong>Alisina’s note:</strong> {`“${underneath.note}”`}
      </p>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={next ? `/mission/${next.number}` : "/mission/report"} look="strong">
          Next: {next?.name ?? report.name}
        </ActionLink>
        <ActionLink href={`/mission/${number}`}>Close the hull</ActionLink>
      </div>
    </div>
  );
}

function View({ view }: { view: Stage["underneath"]["view"] }) {
  switch (view.kind) {
    case "steps":
      return (
        <>
          <Steps steps={view.steps} />
          {view.conclusion && <p className="text-xl font-medium">{view.conclusion}</p>}
        </>
      );
    case "route":
      return <FollowRoute view={view} />;
    case "pipeline":
      return <BreakSearch view={view} />;
    case "repair":
      return <RepairAssistant view={view} />;
    case "system":
      return <PartList view={view} />;
  }
}
