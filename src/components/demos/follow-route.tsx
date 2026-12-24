"use client";

import { useState } from "react";
import type { RouteView } from "@/content/scene";
import { Options } from "../options";

/** Scene 3, underneath: where the documents travel when the model runs in different places. */
export function FollowRoute({ view }: { view: RouteView }) {
  const [name, setName] = useState(view.places[0].name);
  const place = view.places.find((option) => option.name === name)!;

  return (
    <div className="flex w-full flex-col gap-5">
      <Options
        question={view.question}
        options={view.places.map(({ name }) => ({ value: name, label: name }))}
        chosen={name}
        onChoose={setName}
      />
      <RouteMap modelName={place.name} staysInside={place.staysInside} />
      <div aria-live="polite" className="flex flex-col gap-4">
        <p className="text-xl font-medium">{place.remark}</p>
        <dl className="flex flex-col gap-1">
          {place.facts.map(({ label, value }) => (
            <div key={label} className="grid grid-cols-2 gap-3">
              <dt>{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function RouteMap({ modelName, staysInside }: { modelName: string; staysInside: boolean }) {
  const modelX = staysInside ? 178 : 312;
  // From the question to the documents, on to the model, and back with the answer.
  const route = `M 60 62 L 60 148 L ${modelX} 105 L 60 62`;

  return (
    <svg viewBox="0 0 380 210" aria-hidden className="w-full fill-ink text-[14px]">
      <rect x="4" y="24" width="236" height="172" className="fill-none stroke-ink" strokeWidth="3" />
      <text x="4" y="15">
        Nordhamn’s walls
      </text>
      <path d={route} className="fill-none stroke-ink opacity-50" strokeWidth="1.5" strokeDasharray="4 5" />
      <Stop x={60} y={62} label="Question" above />
      <Stop x={60} y={148} label="Documents" />
      <Stop x={modelX} y={105} label={modelName} />
      <circle
        // A new key starts the journey from the beginning.
        key={modelName}
        r="7"
        className="fill-white motion-safe:animate-[travel_5s_linear_infinite] motion-reduce:hidden"
        style={{ offsetPath: `path("${route}")` }}
      />
    </svg>
  );
}

function Stop({ x, y, label, above = false }: { x: number; y: number; label: string; above?: boolean }) {
  return (
    <>
      <circle cx={x} cy={y} r="10" />
      <text x={x} y={above ? y - 17 : y + 29} textAnchor="middle">
        {label}
      </text>
    </>
  );
}
