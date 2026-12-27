import type { DoorName } from "@/cosmos/show-cosmos";

/**
 * The buttons beside the picture and the things in the picture are the same three doors. They stand
 * in different parts of the page, so they tell each other what the visitor does.
 */
type Signal = { kind: "point"; name: DoorName | null } | { kind: "enter"; name: DoorName };
const listeners = new Set<(signal: Signal) => void>();

export const tellDoors = (signal: Signal) => listeners.forEach((listener) => listener(signal));

export function listenToDoors(listener: (signal: Signal) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
