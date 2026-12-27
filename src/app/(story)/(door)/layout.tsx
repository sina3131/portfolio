import { DoorLinks } from "@/components/door-links";
import { DoorPlayground } from "@/components/door-playground";
import { door } from "@/content/door";

export default function DoorLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 lg:gap-0">
      <h1 className="title order-1 text-[2.6rem] sm:text-6xl xl:text-7xl">
        {door.opening}
        <span className="text-goal">.</span>
      </h1>
      <DoorPlayground />
      <div className="order-4 flex flex-col gap-7 lg:mt-7">
        <p className="max-w-md text-xl leading-relaxed text-soft">{door.who}</p>
        <DoorLinks />
        <div className="max-w-md text-[15px] text-soft">{children}</div>
      </div>
    </div>
  );
}
