import type { Stage } from "../stage";
import { arrival } from "./arrival";
import { brain } from "./brain";
import { launch } from "./launch";
import { library } from "./library";
import { plan } from "./plan";
import { problem } from "./problem";

/** The steps in the order of the mission. The first one gets the address /mission/1. */
export const stages: Stage[] = [problem, plan, brain, library, launch, arrival];

/** Every step with its number, for the links between them. */
export const stageList = stages.map(({ name }, index) => ({ number: index + 1, name }));

/** The addresses that exist. Any other number gives "page not found". */
export const stageNumbers = stageList.map(({ number }) => ({ number: String(number) }));

export function getStage(number: string): Stage {
  return stages[Number(number) - 1];
}
