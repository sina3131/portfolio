"use client";

import { useSyncExternalStore } from "react";
import { describeSky } from "@/content/sky-now";

const MINUTE = 60_000;

function subscribe(tell: () => void) {
  const timer = setInterval(tell, MINUTE);
  return () => clearInterval(timer);
}

/** The real sun and moon, in one line. The server can't know when somebody reads the page, so the browser writes it. */
export function SkyNow() {
  const minute = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / MINUTE), () => null);
  return <p className="mt-2 min-h-[3lh] text-[14px] leading-snug sm:min-h-[2lh]">{minute && describeSky(new Date(minute * MINUTE))}</p>;
}
