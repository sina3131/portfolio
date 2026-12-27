import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { Choices } from "@/components/choices";
import { SortProblems } from "@/components/demos/sort-problems";
import { TrySearch } from "@/components/demos/try-search";
import { StageLinks } from "@/components/stage-links";
import { getStage, stageList, stageNumbers } from "@/content/mission";
import { report } from "@/content/report";
import type { Stage } from "@/content/stage";

type Props = PageProps<"/mission/[number]">;

export const dynamicParams = false;
export const generateStaticParams = () => stageNumbers;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  const { name, surface } = getStage(number);
  return { title: `Step ${number}: ${name}`, description: surface.description };
}

/** Outside the ship: something happens, and the visitor decides. */
export default async function Outside({ params }: Props) {
  const { number } = await params;
  const { surface, skill } = getStage(number);
  const next = stageList[Number(number)];

  return (
    <div className="flex flex-col items-start gap-5">
      <StageLinks current={Number(number)} />
      <p className="font-semibold">{surface.time}</p>
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">{surface.opening}</h1>
      {surface.then && <p>{surface.then}</p>}
      <Task task={surface.task} />
      <p className="border-l border-gold/70 pl-4">
        <strong>How I work: {skill.title.toLowerCase()}.</strong> {skill.text}
      </p>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={`/mission/${number}/underneath`} look="strong">
          Look under the hull
        </ActionLink>
        <ActionLink href={next ? `/mission/${next.number}` : "/mission/report"}>Next: {next?.name ?? report.name}</ActionLink>
      </div>
    </div>
  );
}

function Task({ task }: { task: Stage["surface"]["task"] }) {
  switch (task.kind) {
    case "choices":
      return <Choices task={task} />;
    case "sort":
      return <SortProblems task={task} />;
    case "search":
      return <TrySearch task={task} />;
  }
}
