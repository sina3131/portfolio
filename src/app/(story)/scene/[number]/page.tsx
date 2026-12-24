import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { Choices } from "@/components/choices";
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
      <p>{surface.then}</p>
      <Choices question={surface.question} choices={surface.choices} />
      <ActionLink href={`/scene/${number}/underneath`} look="strong">
        Look underneath
      </ActionLink>
    </div>
  );
}
