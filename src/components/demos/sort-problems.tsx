"use client";

import { useState } from "react";
import type { SortTask } from "@/content/stage";
import { tell } from "@/ship/news";
import { Options } from "../options";

export function SortProblems({ task }: { task: SortTask }) {
  const [given, setGiven] = useState<Record<string, string>>({});
  const { problems, answers } = task;
  const isAllRight = (answers: Record<string, string>) => problems.every(({ text, best }) => answers[text] === best);
  const allRight = isAllRight(given);
  const sameForAll = problems.every(({ text }) => given[text] === answers[0]);

  function give(problem: string, best: string, answer: string) {
    const next = { ...given, [problem]: answer };
    setGiven(next);
    if (answer !== best) tell({ kind: "choice", isRight: false });
    else if (isAllRight(next)) tell({ kind: "choice", isRight: true });
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-xl font-medium">{task.question}</h2>
      {problems.map(({ text, best, why }) => (
        <div key={text}>
          <Options
            question={text}
            options={answers.map((answer) => ({ value: answer, label: answer }))}
            chosen={given[text] ?? null}
            onChoose={(answer) => give(text, best, answer)}
          />
          <p aria-live="polite" className="mt-2 min-h-[1.5em]">
            {given[text] && (given[text] === best ? `Yes. ${why}` : task.tryAgain)}
          </p>
        </div>
      ))}
      <p aria-live="polite" className="text-xl font-medium empty:hidden">
        {allRight && task.allRight}
        {sameForAll && task.sameForAll}
      </p>
    </section>
  );
}
