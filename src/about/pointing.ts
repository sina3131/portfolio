import type { ThingName } from "./things";

/** The list beside the picture tells the picture which thing the visitor points at. */
const listeners = new Set<(name: ThingName | null) => void>();
export const pointAt = (name: ThingName | null) => listeners.forEach((listener) => listener(name));
export function onPoint(listener: (name: ThingName | null) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
