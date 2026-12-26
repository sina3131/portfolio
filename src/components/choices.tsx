"use client";

import { useRef, useState } from "react";
import type { Choice, ChoicesTask } from "@/content/stage";
import { tell } from "@/ship/news";
import { ActionButton } from "./action";

export function Choices({ task: { question, choices } }: { task: ChoicesTask }) {
  const [picked, setPicked] = useState<Choice | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  function pick(choice: Choice | null) {
    setPicked(choice);
    // The choice that moves the story forward has no way back.
    if (choice) tell({ kind: "choice", isRight: !choice.back });
    // The button that was pressed disappears, so the keyboard needs a new place to stand.
    boxRef.current?.focus({ preventScroll: true });
  }

  return (
    <div ref={boxRef} tabIndex={-1} aria-live="polite" className="outline-none">
      {picked ? (
        <div className="flex flex-col items-start gap-4">
          <p className="text-xl font-medium">{picked.result}</p>
          {picked.back && <ActionButton onClick={() => pick(null)}>{picked.back}</ActionButton>}
        </div>
      ) : (
        <div className="flex flex-col items-start gap-2.5">
          <p className="font-semibold">{question}</p>
          {choices.map((choice) => (
            <ActionButton key={choice.label} onClick={() => pick(choice)}>
              {choice.label}
            </ActionButton>
          ))}
        </div>
      )}
    </div>
  );
}
