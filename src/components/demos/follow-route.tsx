"use client";

import { useEffect, useState } from "react";
import type { RouteView } from "@/content/stage";
import { tell } from "@/ship/news";
import { Options } from "../options";

/** Step 3, under the hull: where the files travel when the model runs in different places. The 3D shows the way. */
export function FollowRoute({ view }: { view: RouteView }) {
  const [name, setName] = useState(view.places[0].name);
  const place = view.places.find((option) => option.name === name)!;
  useEffect(() => tell({ kind: "place", name }), [name]);

  return (
    <div className="flex w-full flex-col gap-5">
      <Options
        question={view.question}
        options={view.places.map(({ name }) => ({ value: name, label: name }))}
        chosen={name}
        onChoose={setName}
      />
      <div aria-live="polite" className="flex flex-col gap-4">
        <p className="text-xl font-medium">{place.remark}</p>
        <p>In a company, this is {place.onEarth}.</p>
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
