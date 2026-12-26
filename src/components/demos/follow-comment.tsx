"use client";

import { useEffect, useState } from "react";
import { linkedInAssist, type Part, partNames } from "@/content/linkedin-assist";
import { tell } from "@/ship/news";
import { Options } from "../options";

const places: Record<Part, { x: number; y: number }> = {
  extension: { x: 58, y: 40 },
  web: { x: 58, y: 180 },
  api: { x: 180, y: 110 },
  jobs: { x: 180, y: 24 },
  memory: { x: 180, y: 196 },
  ai: { x: 306, y: 110 },
  model: { x: 306, y: 196 },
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
  // The same parts light up inside the robot.
  useEffect(() => tell({ kind: "work", parts: step.parts as Part[] }), [step]);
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
          const { x, y } = places[part];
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
                {partNames[part]}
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
