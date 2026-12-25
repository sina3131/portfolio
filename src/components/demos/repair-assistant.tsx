"use client";

import { useState } from "react";
import type { RepairView } from "@/content/scene";
import { askAssistant, repairs, type Repair } from "@/demos/assistant";

/** Scene 5, underneath: turn repairs on and off and see what the assistant answers. */
export function RepairAssistant({ view }: { view: RepairView }) {
  const [on, setOn] = useState<ReadonlySet<Repair>>(new Set());
  const { answer, source, test, isCorrect, isUnsure } = askAssistant(on);

  function toggle(repair: Repair) {
    const next = new Set(on);
    if (!next.delete(repair)) next.add(repair);
    setOn(next);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p>Customer: “{view.customer}”</p>
        <div aria-live="polite" className="rounded-lg border-[1.5px] border-ink p-4">
          <p className="text-xl font-medium text-white">Assistant: “{answer}”</p>
          {source && <p>Source: {source}</p>}
          <p className="mt-1">
            {isCorrect && "Correct. It has been three days since the new price list."}
            {isUnsure && "Not an answer, but not a wrong one either. Karin gets the question."}
            {!isCorrect && !isUnsure && "Wrong. It is three days now."}
          </p>
          {test && <p className="mt-1 font-semibold">The test {test}.</p>}
        </div>
      </div>
      <fieldset>
        <legend className="font-semibold">{view.invitation}</legend>
        {repairs.map(({ id, label }) => (
          <label key={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
            <input
              type="checkbox"
              checked={on.has(id)}
              onChange={() => toggle(id)}
              className="mt-0.5 size-5 shrink-0 accent-ink outline-offset-3 outline-ink focus-visible:outline-3"
            />
            {label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
