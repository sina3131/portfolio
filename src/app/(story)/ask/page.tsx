import type { Metadata } from "next";
import { AskAlisina } from "@/components/ask-alisina";
import { ask } from "@/content/answers";

export const metadata: Metadata = { title: ask.title, description: ask.description };

export default function Ask() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-4xl leading-none font-medium tracking-tight">{ask.opening}</h1>
      <AskAlisina />
      <p>{ask.how}</p>
    </div>
  );
}
