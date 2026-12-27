"use client";

import { useId } from "react";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  /** True when every push should multiply the value instead of adding to it. */
  multiplies?: boolean;
  /** Only allows whole numbers. */
  whole?: boolean;
  /** Stands right after the number, such as %. */
  unit?: string;
  onChange: (value: number) => void;
};

const notches = 100;

/** Changes one number. Small numbers need finer control, so the slider can also multiply. */
export function Slider({ label, value, min, max, multiplies, whole, unit = "", onChange }: Props) {
  const id = useId();
  const range = whole ? { min, max } : { min: 0, max: notches };
  const toPlace = () => {
    if (whole) return value;
    const share = multiplies
      ? Math.log(value / min) / Math.log(max / min)
      : (value - min) / (max - min);
    return Math.round(share * notches);
  };
  const toValue = (place: number) => {
    if (whole) return place;
    const share = place / notches;
    return multiplies ? min * (max / min) ** share : min + share * (max - min);
  };
  const shown = (whole ? String(value) : value.toFixed(value < 0.1 && multiplies ? 3 : 2)) + unit;

  return (
    <div className="grid min-w-0 grid-cols-[1fr_auto] gap-x-3">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <output htmlFor={id} className="tabular-nums">
        {shown}
      </output>
      <input
        id={id}
        type="range"
        {...range}
        value={toPlace()}
        aria-valuetext={shown}
        onChange={(event) => onChange(toValue(Number(event.target.value)))}
        className="slider col-span-2 outline-offset-2 outline-ink focus-visible:outline-3"
      />
    </div>
  );
}
