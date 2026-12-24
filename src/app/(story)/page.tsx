import { ActionLink } from "@/components/action";
import { door } from "@/content/door";

export default function Door() {
  return (
    <>
      <h1 className="text-4xl leading-none font-medium tracking-tight xl:text-6xl">{door.opening}</h1>
      <p className="mt-5 text-xl">{door.who}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <ActionLink href="/short">{door.toShortVersion}</ActionLink>
        <ActionLink href="/scene/1" look="strong">
          {door.toStory}
        </ActionLink>
      </div>
    </>
  );
}
