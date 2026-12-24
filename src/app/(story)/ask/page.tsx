import type { Metadata } from "next";
import { connection } from "next/server";
import { AskAlisina } from "@/components/ask-alisina";
import { ask } from "@/content/answers";
import { getAnswerService } from "@/server/answer-service";

export const metadata: Metadata = { title: ask.title, description: ask.description };

export default async function Ask() {
  // Look for the service when somebody visits, so the same Docker image works with and without it.
  await connection();
  const hasModel = getAnswerService() !== null;

  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="text-4xl leading-none font-medium tracking-tight">{ask.opening}</h1>
      <AskAlisina hasModel={hasModel} />
      <p>{hasModel ? ask.howWithModel : ask.how}</p>
    </div>
  );
}
