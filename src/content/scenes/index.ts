import type { Scene } from "../scene";
import { arrival } from "./arrival";

/** The scenes in the order of the story. The first one gets the address /scene/1. */
const scenes: Scene[] = [arrival];

/** The addresses that exist. Any other number gives "page not found". */
export const sceneNumbers = scenes.map((_, index) => ({ number: String(index + 1) }));

export function getScene(number: string): Scene {
  return scenes[Number(number) - 1];
}
