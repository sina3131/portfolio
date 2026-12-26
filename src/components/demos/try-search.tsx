"use client";

import { useState } from "react";
import { question } from "@/content/documents";
import type { SearchTask } from "@/content/stage";
import meaningScores from "@/search/meaning-scores.json";
import { search, type SearchMode } from "@/search/search";
import { tell } from "@/ship/news";
import { Options } from "../options";
import { PassageList } from "./passage-list";

/** Step 4: the same question, searched in three ways. */
export function TrySearch({ task }: { task: SearchTask }) {
  const [mode, setMode] = useState<SearchMode | null>(null);
  const chosen = task.modes.find((option) => option.mode === mode);

  function choose(mode: SearchMode) {
    setMode(mode);
    tell({ kind: "search" });
    if (mode === "both") tell({ kind: "choice", isRight: true });
  }

  return (
    <section className="flex flex-col gap-4">
      <Options
        question={task.question}
        options={task.modes.map(({ mode, label }) => ({ value: mode, label }))}
        chosen={mode}
        onChoose={choose}
      />
      <div aria-live="polite" className="flex flex-col gap-4 empty:hidden">
        {chosen && (
          <>
            <PassageList
              passages={search({ question, mode: chosen.mode, size: "paragraph", count: 2, meaningScores })}
            />
            <p className="text-xl font-medium">Mira: “{chosen.mira}”</p>
            {chosen.remark && <p>{chosen.remark}</p>}
          </>
        )}
      </div>
    </section>
  );
}
