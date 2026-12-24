import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { getScene, sceneNumbers } from "@/content/scenes";

type Props = PageProps<"/scene/[number]/underneath">;

export const dynamicParams = false;
export const generateStaticParams = () => sceneNumbers;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { number } = await params;
  const { underneath } = getScene(number);
  return { title: `Scene ${number}, underneath`, description: underneath.description };
}

export default async function SceneUnderneath({ params }: Props) {
  const { number } = await params;
  const { underneath } = getScene(number);

  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        {underneath.title}
      </h1>
      <ol className="flex list-decimal flex-col gap-2 pl-6">
        {underneath.steps.map(({ text, important }) => (
          <li key={text} className={important ? "text-2xl font-semibold text-white" : undefined}>
            {text}
          </li>
        ))}
      </ol>
      <p className="text-xl font-medium">{underneath.conclusion}</p>
      <p>
        <strong>Alisina’s note:</strong> {`“${underneath.note}”`}
      </p>
      <ActionLink href={`/scene/${number}`} look="strong">
        Back to the surface
      </ActionLink>
    </div>
  );
}
