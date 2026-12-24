"use client";

import { useRef, useState } from "react";
import { ActionButton } from "./action";

export type Choice = {
  label: string;
  result: string;
  /** The words on the button back. The choice that moves the story forward has none. */
  back?: string;
};

export function Choices({ question, choices }: { question: string; choices: Choice[] }) {
  const [picked, setPicked] = useState<Choice | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  function pick(choice: Choice | null) {
    setPicked(choice);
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
