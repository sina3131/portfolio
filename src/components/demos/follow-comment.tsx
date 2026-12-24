"use client";

import { useState } from "react";
import { linkedInAssist, type Part } from "@/content/linkedin-assist";
import { Options } from "../options";

const places: Record<Part, { x: number; y: number; name: string }> = {
  extension: { x: 58, y: 40, name: "Extension" },
  web: { x: 58, y: 180, name: "Web app" },
  api: { x: 180, y: 110, name: "API" },
  jobs: { x: 180, y: 24, name: "Jobs" },
  memory: { x: 180, y: 196, name: "Memory" },
  ai: { x: 306, y: 110, name: "AI service" },
  model: { x: 306, y: 196, name: "Model" },
};

const lines: [Part, Part][] = [
  ["extension", "api"],
  ["web", "api"],
  ["api", "jobs"],
  ["api", "memory"],
  ["api", "ai"],
  ["ai", "model"],
];

/** The parts of LinkedIn Assist. The parts that work in the chosen step are bright. */
export function FollowComment() {
  const { flow, flowQuestion } = linkedInAssist.underneath;
  const [name, setName] = useState(flow[0].name);
  const step = flow.find((option) => option.name === name)!;
  const isBusy = (part: Part) => (step.parts as Part[]).includes(part);

  return (
    <section className="flex w-full flex-col gap-4">
      <Options
        question={flowQuestion}
        options={flow.map(({ name }, index) => ({ value: name, label: `${index + 1}. ${name}` }))}
        chosen={name}
        onChoose={setName}
      />
      <svg viewBox="0 0 364 220" aria-hidden className="w-full text-[14px]">
        {lines.map(([from, to]) => (
          <line
            key={from + to}
            x1={places[from].x}
            y1={places[from].y}
            x2={places[to].x}
            y2={places[to].y}
            strokeWidth={isBusy(from) && isBusy(to) ? 4 : 1.5}
            className={isBusy(from) && isBusy(to) ? "stroke-white" : "stroke-ink opacity-50"}
          />
        ))}
        {(Object.keys(places) as Part[]).map((part) => {
          const { x, y, name } = places[part];
          return (
            <g key={part}>
              <rect
                x={x - 48}
                y={y - 19}
                width="96"
                height="38"
                rx="8"
                strokeWidth="1.5"
                className={isBusy(part) ? "fill-ink stroke-ink" : "fill-ground stroke-ink"}
              />
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                className={isBusy(part) ? "fill-ground font-semibold" : "fill-ink"}
              >
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <p aria-live="polite" className="min-h-[7.5em] sm:min-h-[6em]">
        {step.text}
      </p>
    </section>
  );
}
