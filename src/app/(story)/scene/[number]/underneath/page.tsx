import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { BreakSearch } from "@/components/demos/break-search";
import { FollowRoute } from "@/components/demos/follow-route";
import { RepairAssistant } from "@/components/demos/repair-assistant";
import { SceneLinks } from "@/components/scene-links";
import { Steps } from "@/components/steps";
import { SystemMap } from "@/components/system-map";
import { booking, linkedIn } from "@/content/contact";
import { ending } from "@/content/ending";
import type { Scene } from "@/content/scene";
import { getScene, sceneList, sceneNumbers } from "@/content/scenes";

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
  const next = sceneList[Number(number)];

  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-2xl leading-tight font-medium tracking-tight xl:text-3xl">
        {underneath.title}
      </h1>
      <View view={underneath.view} />
      <p>
        <strong>Alisina’s note:</strong> {`“${underneath.note}”`}
      </p>
      {!next && <Ending />}
      <div className="flex flex-wrap gap-3">
        {next && (
          <ActionLink href={`/scene/${next.number}`} look="strong">
            Next: {next.name}
          </ActionLink>
        )}
        <ActionLink href={`/scene/${number}`}>Back to the surface</ActionLink>
      </div>
      <SceneLinks current={Number(number)} />
    </div>
  );
}

function View({ view }: { view: Scene["underneath"]["view"] }) {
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
      return <SystemMap view={view} />;
  }
}

/** The last words of the story. */
function Ending() {
  return (
    <section className="my-4 flex flex-col items-start gap-5">
      <p>{ending.karin}</p>
      <h2 className="text-3xl leading-tight font-medium tracking-tight text-balance">
        {ending.question}
      </h2>
      <div className="flex flex-wrap gap-3">
        <ActionLink href={booking.href} look="strong">
          {booking.label}
        </ActionLink>
        <ActionLink href={linkedIn}>{ending.toLinkedIn}</ActionLink>
        <ActionLink href="/short">{ending.toShortVersion}</ActionLink>
      </div>
    </section>
  );
}
