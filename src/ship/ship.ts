import { Group, PointLight, Vector3 } from "three";
import { createFollower } from "@/space/motion";
import { createFlame, createThoughts, type Specks } from "./effects";
import type { Paints } from "./paint";
import { ANTENNA_AT, BRAIN_AT, createAntenna, createBackbone, createBrain, createCabin, createEngines, createPower, createRing, ENGINES, FLAME_AT, type Part, type PartName, POWER_AT, RING_AT } from "./parts";
import { LAST_STEP, PARTS } from "./views";

const makers: Record<PartName, { make: (paints: Paints) => Part; at: number }> = {
  backbone: { make: createBackbone, at: 0 },
  cabin: { make: createCabin, at: 0 },
  ring: { make: createRing, at: RING_AT },
  brain: { make: createBrain, at: BRAIN_AT },
  power: { make: createPower, at: POWER_AT },
  antenna: { make: createAntenna, at: ANTENNA_AT },
  engines: { make: createEngines, at: 0 },
};
/** Where a part touches the ship, so that the sparks fly at the right place. */
const JOINTS: Record<PartName, number> = { backbone: 0, cabin: 3.1, ring: RING_AT, brain: BRAIN_AT, power: POWER_AT, antenna: ANTENNA_AT, engines: -3.1 };
/** For how many seconds a part flies to its place. */
const FLIGHT = 3.4;

const soft = (share: number) => share * share * (3 - 2 * share);

function createParts(paints: Paints, root: Group) {
  return PARTS.map(({ name, step }, i) => () => {
    const { make, at } = makers[name];
    const part = make(paints);
    const holder = new Group();
    holder.position.x = at;
    holder.add(part.solid, part.ghost);
    root.add(holder);
    // Two parts in the same step come one after the other.
    const wait = PARTS.slice(0, i).filter((other) => other.step === step).length * 1.3;
    return { ...part, name, step, wait, age: -1, isMounted: false, plan: { ...part.plan, strength: createFollower(1, 0.7) } };
  });
}

/**
 * The ship: blue light where it is only planned, and metal where it is built. It takes a while to
 * make, so this stops after every part ("yield"), and whoever asked decides when to go on.
 */
export function* createShip(paints: Paints) {
  const root = new Group();
  const parts: ReturnType<ReturnType<typeof createParts>[number]>[] = [];
  for (const make of createParts(paints, root)) {
    parts.push(make());
    yield;
  }
  const flames = ENGINES.map(([y, z]) => {
    const flame = createFlame(0.46, 5.2, "#7d9dff");
    flame.root.position.set(FLAME_AT, y, z);
    flame.root.rotation.z = -Math.PI / 2;
    root.add(flame.root);
    return flame;
  });
  // The flames light up the tanks and everything else around them.
  const fire = new PointLight("#8fb0ff", 0, 9, 1.6);
  fire.position.set(FLAME_AT - 0.5, 0, 0);
  root.add(fire);
  const thoughts = createThoughts();
  thoughts.root.position.x = BRAIN_AT;
  root.add(thoughts.root);
  const spot = new Vector3();

  return {
    root,
    /** Builds everything up to this step. The parts that are new fly in, unless "isQuick". */
    build(step: number, isQuick: boolean) {
      for (const part of parts) {
        const shouldStand = part.step <= step;
        if (shouldStand && !part.isMounted) part.age = isQuick || part.step < Math.min(step, LAST_STEP) ? 99 : -part.wait;
        part.isMounted = shouldStand;
      }
    },
    /** Are all parts that should be here in their places? */
    isWhole: () => parts.every((part) => !part.isMounted || part.age >= FLIGHT),
    update(time: number, passed: number, { pixel, isOpen, power, point, specks, isCalm }: { pixel: number; isOpen: boolean; power: number; point: number | null; specks: Specks; isCalm: boolean }) {
      for (const part of parts) {
        const before = part.age;
        if (part.isMounted) part.age += passed;
        const share = Math.min(1, Math.max(0, part.age / FLIGHT));
        const way = 1 - soft(soft(share));
        part.solid.visible = part.isMounted && part.age > 0;
        part.solid.position.set(...(part.from.map((one) => one * way) as [number, number, number]));
        part.update?.(time, part.age > FLIGHT * 3 ? 1 : Math.min(1, Math.max(0, part.age / (FLIGHT * 1.9))));
        if (before < FLIGHT && part.age >= FLIGHT && before > 0) {
          for (let i = 0; i < 10; i++) {
            const angle = (i / 10) * Math.PI * 2;
            specks.burst(spot.set(JOINTS[part.name], Math.cos(angle) * 0.7, Math.sin(angle) * 0.7), 9, 1.5, { life: 1.1, size: 0.07, tint: "#ffca7a" });
          }
        }
        const { ghost, glow, strength } = part.plan;
        const isMarked = point !== null && (part.step === point || point === LAST_STEP);
        strength.target = isMarked ? 0.85 : part.isMounted && share === 1 ? 0 : 1;
        if (isCalm) strength.jump(strength.target);
        else strength.move(passed);
        ghost.value = strength.value;
        glow.value = isMarked ? 1.5 : 0.9 + 0.1 * Math.sin(time * 1.7 - part.step);
        part.ghost.visible = isOpen || strength.value > 0.01;
      }
      const brain = parts.find(({ name }) => name === "brain")!;
      thoughts.update(time, pixel, isOpen && brain.isMounted ? 1 : 0);
      fire.intensity = 26 * power * (0.94 + 0.06 * Math.sin(time * 43));
      for (const flame of flames) flame.update(time, power);
    },
  };
}
export type Ship = ReturnType<typeof createShip> extends Generator<unknown, infer Made> ? Made : never;
