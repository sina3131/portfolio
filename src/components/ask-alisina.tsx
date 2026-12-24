"use client";

import { useState } from "react";
import { answers, ask, type Answer } from "@/content/answers";
import { linkedIn } from "@/content/ending";
import { findAnswer } from "@/demos/find-answer";
import { ActionButton, ActionLink } from "./action";
import { TextField } from "./text-field";

export function AskAlisina() {
  const [question, setQuestion] = useState("");
  /** The latest answer, null if there was none, and undefined before the first question. */
  const [found, setFound] = useState<Answer | null>();

  return (
    <div className="flex w-full flex-col gap-5">
      <form
        className="flex flex-col items-start gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (question.trim()) setFound(findAnswer(question));
        }}
      >
        <TextField label={ask.label} value={question} onChange={setQuestion} />
        <ActionButton look="strong" type="submit">
          Ask
        </ActionButton>
      </form>

      <div aria-live="polite" className="empty:hidden">
        {found && (
          <div className="flex flex-col items-start gap-3 border-l-3 border-ink pl-4">
            <h2 className="font-semibold">{found.question}</h2>
            <p className="text-xl font-medium">{found.answer}</p>
            {found.link && <ActionLink href={found.link.href}>{found.link.label}</ActionLink>}
          </div>
        )}
        {found === null && (
          <div className="flex flex-col items-start gap-3 border-l-3 border-ink pl-4">
            <p className="text-xl font-medium">{ask.noAnswer}</p>
            <ActionLink href={linkedIn}>{ask.toLinkedIn}</ActionLink>
          </div>
        )}
      </div>

      <div className="flex flex-col items-start gap-2">
        <p className="font-semibold">{ask.hint}</p>
        {answers.map((answer) => (
          <ActionButton key={answer.question} onClick={() => setFound(answer)}>
            {answer.question}
          </ActionButton>
        ))}
      </div>
    </div>
  );
}
