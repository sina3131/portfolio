import { ActionLink } from "@/components/action";
import { DoorPlayground } from "@/components/door-playground";
import { door } from "@/content/door";

export default function DoorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5 lg:gap-0">
      <h1 className="order-1 text-4xl leading-none font-medium tracking-tight text-balance xl:text-6xl">
        {door.opening}
        <span className="text-goal">.</span>
      </h1>
      <DoorPlayground />
      <div className="order-4 flex flex-col gap-5 lg:mt-6">
        <p className="space-text text-xl">{door.who}</p>
        <div className="flex flex-wrap gap-3">
          <ActionLink href="/short">{door.toShortVersion}</ActionLink>
          <ActionLink href="/mission/1" look="strong">
            {door.toStory}
          </ActionLink>
        </div>
        <div className="space-text border-l-3 border-ink pl-4 lg:mt-3">{children}</div>
      </div>
    </div>
  );
}
