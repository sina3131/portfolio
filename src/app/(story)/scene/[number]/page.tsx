import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { Choices } from "@/components/choices";
import { SortProblems } from "@/components/demos/sort-problems";
import { TrySearch } from "@/components/demos/try-search";
import { SceneLinks } from "@/components/scene-links";
import type { Scene } from "@/content/scene";
import { getScene, sceneNumbers } from "@/content/scenes";

type Props = PageProps<"/scene/[number]">;

export const dynamicParams = false;
export const generateStaticParams = () => sceneNumbers;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  const { name, surface } = getScene(number);
  return { title: `Scene ${number}: ${name}`, description: surface.description };
}

export default async function SceneSurface({ params }: Props) {
  const { number } = await params;
  const { surface } = getScene(number);

  return (
    <div className="flex flex-col items-start gap-5">
      <p className="font-semibold">{surface.time}</p>
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        {surface.opening}
      </h1>
      {surface.then && <p>{surface.then}</p>}
      <Task task={surface.task} />
      <ActionLink href={`/scene/${number}/underneath`} look="strong">
        Look underneath
      </ActionLink>
      <SceneLinks current={Number(number)} />
    </div>
  );
}

function Task({ task }: { task: Scene["surface"]["task"] }) {
  switch (task.kind) {
    case "choices":
      return <Choices task={task} />;
    case "sort":
      return <SortProblems task={task} />;
    case "search":
      return <TrySearch task={task} />;
  }
}
