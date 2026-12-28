"use client";

import { useState } from "react";
import { testing } from "@/content/testing";
import { BAR } from "@/demos/find-answer";
import { testSearch, type SetName } from "@/evaluation/test-search";
import { Options } from "../options";
import { Slider } from "../slider";

/** The real test of the search on the Ask page, running in the browser of the visitor. */
export function TestSearch() {
  const [name, setName] = useState<SetName>("new");
  const [percent, setPercent] = useState(BAR * 100);
  const { total, right, wrong, silent, mistakes } = testSearch(name, percent / 100);
  const parts = [
    { count: right, label: testing.right, look: "bg-gold" },
    { count: wrong, label: testing.wrong, look: "bg-ink" },
    { count: silent, label: testing.silent, look: "border border-ink/60" },
  ];

  return (
    <div className="flex w-full flex-col gap-5">
      <Options question={testing.setQuestion} options={testing.sets} chosen={name} onChoose={setName} />
      <div className="flex flex-col gap-1">
        <Slider label={testing.bar} value={percent} min={0} max={80} whole unit="%" onChange={setPercent} />
        <p className="text-[15px] text-soft">{testing.barHint}</p>
      </div>

      <div aria-live="polite" className="flex flex-col gap-3">
        <p className="text-4xl font-medium tracking-tight tabular-nums">
          {right} of {total} {testing.right}
        </p>
        <div aria-hidden className="flex h-4 gap-1">
          {parts.map(({ count, label, look }) => (
            <span key={label} style={{ flexGrow: count }} className={`rounded-full ${count ? look : "hidden"}`} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {parts.map(({ count, label, look }) => (
            <li key={label} className="flex items-center gap-2">
              <span aria-hidden className={`size-3 rounded-full ${look}`} />
              {count} {label}
            </li>
          ))}
        </ul>
      </div>

      <details className="border-y border-line py-2">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold outline-offset-2 focus-visible:outline-3">
          {testing.mistakesTitle}
        </summary>
        {mistakes.length ? (
          <ul className="flex flex-col gap-4 py-3">
            {mistakes.map(({ question, expected, picked }) => (
              <li key={question}>
                <p dir="auto" className="font-medium">
                  {question}
                </p>
                <p>
                  {testing.should} {expected ?? testing.nothing}
                </p>
                <p className="text-soft">
                  {testing.picked} {picked ?? testing.nothing}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3">{testing.noMistakes}</p>
        )}
      </details>
    </div>
  );
}
