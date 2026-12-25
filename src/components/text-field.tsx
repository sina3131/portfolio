"use client";

import { useId } from "react";

type Props = { label: string; value: string; onChange: (value: string) => void; rows?: number };

/** A field to write in. With one row it is a single line. */
export function TextField({ label, value, onChange, rows = 1 }: Props) {
  const id = useId();
  const shared = {
    id,
    value,
    className:
      "w-full rounded-lg border-[1.5px] border-ink bg-transparent px-4 py-2.5 outline-offset-3 outline-ink focus-visible:outline-3",
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className="flex w-full flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {rows > 1 ? (
        <textarea {...shared} rows={rows} maxLength={600} />
      ) : (
        <input {...shared} type="text" maxLength={200} autoComplete="off" />
      )}
    </div>
  );
}
