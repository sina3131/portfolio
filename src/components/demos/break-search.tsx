"use client";

import { useState } from "react";
import { question } from "@/content/documents";
import type { PipelineView } from "@/content/scene";
import { checkPassages } from "@/demos/check-passages";
import meaningScores from "@/search/meaning-scores.json";
import type { PassageSize } from "@/search/passages";
import { search } from "@/search/search";
import { Options } from "../options";
import { Steps } from "../steps";
import { PassageList } from "./passage-list";

const sizes: { value: PassageSize; label: string }[] = [
  { value: "sentence", label: "One sentence" },
  { value: "paragraph", label: "One paragraph" },
  { value: "document", label: "Whole document" },
];
const counts = [1, 2, 4].map((count) => ({ value: count, label: String(count) }));

/** Scene 4, underneath: change what the model gets to read. */
export function BreakSearch({ view }: { view: PipelineView }) {
  const [size, setSize] = useState<PassageSize>("paragraph");
  const [count, setCount] = useState(2);
  const passages = search({ question, mode: "both", size, count, meaningScores });
  const { hasRule, hasException, unrelated, words } = checkPassages(passages);

  return (
    <div className="flex flex-col gap-5">
      <Steps steps={view.steps} />
      <h2 className="mt-2 text-xl font-medium">{view.invitation}</h2>
      <p>The customer asks: “{question}”</p>
      <Options question="Size of each passage" options={sizes} chosen={size} onChoose={setSize} />
      <Options
        question="Passages from each search"
        options={counts}
        chosen={count}
        onChoose={setCount}
      />
      <div aria-live="polite">
        <h3 className="font-semibold">What the model gets to read</h3>
        <ul className="mt-2 flex flex-col gap-1">
          <Check ok={hasRule} good="It has the rule: three free days." bad="The rule about free days is missing." />
          <Check
            ok={hasException}
            good="It has the exception for this customer: weekends do not count."
            bad="The exception for this customer is missing. The answer will sound right and be wrong."
          />
          <Check
            ok={unrelated === 0}
            good="Nothing unrelated came along."
            bad={`Unrelated passages: ${unrelated}. The model may use them anyway.`}
          />
          <li>Words to read: {words}</li>
        </ul>
      </div>
      <PassageList passages={passages} />
    </div>
  );
}

function Check({ ok, good, bad }: { ok: boolean; good: string; bad: string }) {
  return (
    <li className={ok ? undefined : "font-semibold text-white"}>
      <span aria-hidden>{ok ? "✓ " : "✕ "}</span>
      {ok ? good : bad}
    </li>
  );
}
