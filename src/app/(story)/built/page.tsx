import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { TextList } from "@/components/text-list";
import { built } from "@/content/built";

export const metadata: Metadata = { title: built.title, description: built.description };

export default function Built() {
  return (
    <div className="flex flex-col items-start gap-6">
      <h1 className="title text-4xl xl:text-5xl">{built.opening}</h1>
      {built.text.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {built.parts.map(({ who, what }) => (
        <TextList key={who} title={who} items={what} />
      ))}
      <TextList title={built.rejectedTitle} items={built.rejected} />
      <TextList title={built.checksTitle} items={built.checks} />
      <TextList title={built.openTitle} items={built.open} />
      <p>{built.madeWith}</p>
      <div className="flex flex-wrap gap-3">
        <ActionLink href="/testing" look="strong">
          {built.toTesting}
        </ActionLink>
        <ActionLink href={built.codeHref}>{built.toCode}</ActionLink>
      </div>
    </div>
  );
}
