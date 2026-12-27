"use client";

import { useRef, useState } from "react";
import { answers, ask, type Answer } from "@/content/answers";
import { linkedIn } from "@/content/contact";
import { askModel } from "@/demos/ask-model";
import { findAnswer } from "@/demos/find-answer";
import { tell } from "@/ship/news";
import { ActionButton, ActionLink } from "./action";
import { TextField } from "./text-field";

type Found = {
  /** Null means that no answer fits. */
  answer: Answer | null;
  /** Who found it, when that is worth saying. */
  by?: string;
};

export function AskAlisina({ hasModel }: { hasModel: boolean }) {
  const [question, setQuestion] = useState("");
  const [found, setFound] = useState<Found | "looking" | null>(null);
  /** Counts the questions, so that a slow reply can never replace a newer one. */
  const latest = useRef(0);

  async function find() {
    if (!question.trim()) return;
    const mine = ++latest.current;
    tell({ kind: "question" });
    if (!hasModel) return setFound({ answer: findAnswer(question) });

    setFound("looking");
    const picked = await askModel(question);
    if (mine !== latest.current) return;
    setFound(
      picked === "asleep"
        ? { answer: findAnswer(question), by: ask.byWords }
        : { answer: picked, by: picked ? ask.byModel : undefined },
    );
  }

  function pick(answer: Answer) {
    latest.current++;
    tell({ kind: "question" });
    setFound({ answer });
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <form
        className="flex flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void find();
        }}
      >
        <TextField label={ask.label} value={question} onChange={setQuestion} />
        <ActionButton look="strong" type="submit">
          Ask
        </ActionButton>
      </form>

      <div aria-live="polite" className="empty:hidden">
        {found === "looking" && <p className="font-semibold">{ask.looking}</p>}
        {found && found !== "looking" && <Reply {...found} />}
      </div>

      <div className="flex flex-col items-start gap-2">
        <p className="font-semibold">{ask.hint}</p>
        {answers.map((answer) => (
          <ActionButton key={answer.question} onClick={() => pick(answer)}>
            {answer.question}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}

function Reply({ answer, by }: Found) {
  const { href, label } = answer ? (answer.link ?? {}) : { href: linkedIn, label: ask.toLinkedIn };
  return (
    <div className="flex flex-col items-start gap-3 border-l border-gold/70 pl-4">
      {answer && <h2 className="font-semibold">{answer.question}</h2>}
      <p className="text-xl font-medium">{answer ? answer.answer : ask.noAnswer}</p>
      {by && <p>{by}</p>}
      {href && <ActionLink href={href}>{label}</ActionLink>}
    </div>
  );
}
