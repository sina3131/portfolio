import { Karin } from "./karin";
import { Side, type SideName } from "./side";

/** One full screen: words on the left and the picture on the right. On a phone, the picture is on top. */
export function Scene({ side, children }: { side: SideName; children: React.ReactNode }) {
  return (
    <Side name={side}>
      <div className="relative flex min-h-svh flex-col px-4 py-6 sm:px-16">
        <p className="font-semibold">Alisina Faramarzi</p>
        <div className="-mx-4 mt-4 h-[38svh] sm:-mx-16 lg:absolute lg:inset-y-0 lg:right-0 lg:mx-0 lg:mt-0 lg:h-auto lg:w-[58%]">
          <Karin side={side} className="block h-full w-full" />
        </div>
        <div className="mt-6 max-w-lg lg:my-auto lg:w-[40%]">{children}</div>
      </div>
    </Side>
  );
}
