import { ActionLink } from "@/components/action";

export default function Door() {
  return (
    <>
      <h1 className="text-4xl leading-none font-medium tracking-tight xl:text-6xl">
        Every company shows you the surface. The work is underneath.
      </h1>
      <div className="mt-7 flex flex-wrap gap-3">
        <ActionLink href="/short">Show me the surface</ActionLink>
        <ActionLink href="/scene/1" look="strong">
          Take me underneath
        </ActionLink>
      </div>
    </>
  );
}
