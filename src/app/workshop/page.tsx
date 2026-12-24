import type { Metadata } from "next";
import { Scene } from "@/components/scene";

export const metadata: Metadata = {
  title: "Workshop",
  robots: { index: false },
};

/** Both sides on one page, so that we can compare them while we build. We remove it before going live. */
export default function Workshop() {
  return (
    <main>
      <h1 className="sr-only">Workshop</h1>
      <Scene side="surface">
        <h2 className="text-4xl leading-none font-medium tracking-tight xl:text-6xl">The surface</h2>
      </Scene>
      <Scene side="underneath">
        <h2 className="text-4xl leading-none font-medium tracking-tight xl:text-6xl">Underneath</h2>
      </Scene>
    </main>
  );
}
