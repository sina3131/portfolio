import type { Scene } from "../scene";
import { arrival } from "./arrival";
import { build } from "./build";
import { design } from "./design";
import { discovery } from "./discovery";
import { launch } from "./launch";
import { value } from "./value";

/** The scenes in the order of the story. The first one gets the address /scene/1. */
const scenes: Scene[] = [arrival, discovery, design, build, launch, value];

/** Every scene with its number, for the links between them. */
export const sceneList = scenes.map(({ name }, index) => ({ number: index + 1, name }));

/** The addresses that exist. Any other number gives "page not found". */
export const sceneNumbers = sceneList.map(({ number }) => ({ number: String(number) }));

export function getScene(number: string): Scene {
  return scenes[Number(number) - 1];
}
