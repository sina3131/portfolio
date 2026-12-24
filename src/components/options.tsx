"use client";

import { useId } from "react";

type Props<Value extends string | number> = {
  question: string;
  options: { value: Value; label: string }[];
  /** The chosen value, or null if the visitor has not chosen yet. */
  chosen: Value | null;
  onChoose: (value: Value) => void;
};

/**
 * One question where only one answer can be chosen at a time.
 * Underneath the round buttons are ordinary radio buttons, so the arrow keys work.
 */
export function Options<Value extends string | number>({ question, options, chosen, onChoose }: Props<Value>) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2.5 font-semibold">{question}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-ink px-4 py-1.5 font-medium underline-offset-4 outline-offset-3 outline-ink hover:underline has-checked:bg-ink has-checked:text-ground has-focus-visible:outline-3"
          >
            <input
              type="radio"
              name={name}
              checked={chosen === value}
              onChange={() => onChoose(value)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
