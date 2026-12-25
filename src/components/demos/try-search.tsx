"use client";

import { useState } from "react";
import { question } from "@/content/documents";
import type { SearchTask } from "@/content/scene";
import meaningScores from "@/search/meaning-scores.json";
import { search, type SearchMode } from "@/search/search";
import { Options } from "../options";
import { PassageList } from "./passage-list";

/** Scene 4, the surface: the same question, searched in three ways. */
export function TrySearch({ task }: { task: SearchTask }) {
  const [mode, setMode] = useState<SearchMode | null>(null);
  const chosen = task.modes.find((option) => option.mode === mode);

  return (
    <section className="flex flex-col gap-4">
      <Options
        question={task.question}
        options={task.modes.map(({ mode, label }) => ({ value: mode, label }))}
        chosen={mode}
        onChoose={setMode}
      />
      <div aria-live="polite" className="flex flex-col gap-4 empty:hidden">
        {chosen && (
          <>
            <PassageList
              passages={search({ question, mode: chosen.mode, size: "paragraph", count: 2, meaningScores })}
            />
            <p className="text-xl font-medium">Karin: “{chosen.karin}”</p>
            {chosen.remark && <p>{chosen.remark}</p>}
          </>
        )}
      </div>
    </section>
  );
}
