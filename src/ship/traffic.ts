import { Group, Quaternion, Vector3 } from "three";
import type { PlaceName } from "@/content/stage";
import { createFollower } from "@/space/motion";
import { createFlame, createMessage } from "./effects";
import type { Paints } from "./paint";
import { ANTENNA_AT, BRAIN_AT } from "./parts";
import { createLander, createRelay, createRocket } from "./rocket";

const UP = new Vector3(0, 1, 0);

/** The rocket that brings cargo: it brakes, waits at the dock and leaves the same way. In seconds. */
const VISIT = { brake: 13, wait: 12, leave: 11, gap: 9 };
const DOCK = new Vector3(3.8, 2.3, -6.2);
const WAY = new Vector3(0.62, 0.5, -0.5).normalize();
const PUSH = 0.62;

/** Everything that flies around the ship: cargo, a lander, a relay station, and messages. */
export function createTraffic(paints: Paints) {
  const root = new Group();
  const rocket = createRocket(paints);
  const rocketFlame = createFlame(0.3, 3.2, "#ff9a5a");
  rocket.add(rocketFlame.root);
  // Its nose points away from us the whole time. A rocket brakes with its tail first.
  rocket.quaternion.copy(new Quaternion().setFromUnitVectors(UP, WAY));
  rocket.scale.setScalar(0.62);

  const lander = createLander(paints);
  const landerFlame = createFlame(0.15, 1.3, "#ffb27a");
  landerFlame.root.position.y = 0.08;
  lander.add(landerFlame.root);
  const HANGER = new Vector3(2.6, -1.55, 0.5);

  const relay = createRelay(paints);
  relay.position.set(5.2, 2.7, -3.6);
  relay.scale.setScalar(0.62);
  const relayIn = createFollower(0, 1);

  const message = createMessage();
  const messageIn = createFollower(0, 0.5);
  root.add(rocket, lander, relay, message.points);

  const [brain, cabin, antenna] = [new Vector3(BRAIN_AT, 0, 0), new Vector3(4.6, 0.1, 0), new Vector3(ANTENNA_AT, 1.9, 0)];
  const [from, to, side] = [new Vector3(), new Vector3(), new Vector3()];
  /** When the lander left the ship, or null. */
  let landingSince: number | null = null;
  let path: PlaceName | "search" | null = null;
  let searchSince = -99;

  return {
    root,
    startSearch: (time: number) => (searchSince = time),
    startLanding: (time: number) => (landingSince ??= time),
    bringLanderBack: () => (landingSince = null),
    update(
      time: number,
      passed: number,
      { pixel, hasRocket, hasLander, place, planet, isCalm }: { pixel: number; hasRocket: boolean; hasLander: boolean; place: PlaceName | null; planet: Vector3; isCalm: boolean },
    ) {
      // Cargo.
      const { brake, wait, leave, gap } = VISIT;
      const round = (time + 7) % (brake + wait + leave + gap);
      const away = round < brake ? brake - round : Math.max(0, round - brake - wait);
      rocket.visible = hasRocket && round < brake + wait + leave;
      rocket.position.copy(DOCK).addScaledVector(WAY, 0.5 * PUSH * away * away);
      rocketFlame.update(time, round < brake || round > brake + wait ? 1 : 0);

      // The lander falls towards the planet, turns its tail to it, and brakes at the end.
      lander.visible = hasLander;
      const age = landingSince === null ? 0 : isCalm ? 5 : time - landingSince;
      lander.scale.setScalar(0.52);
      const far = age < 1.5 ? 0 : (age - 1.5) ** 2 * 0.42;
      lander.position.copy(HANGER).addScaledVector(planet, far);
      lander.position.y -= Math.min(1, age / 1.5) * 0.5;
      const turned = new Quaternion().setFromUnitVectors(UP, planet.clone().negate());
      lander.quaternion.identity().slerp(turned, Math.min(1, Math.max(0, (age - 0.8) / 3)));
      landerFlame.update(time, age > 1 && age < 2.4 ? 0.8 : age > 9 ? 1 : 0);
      if (age > 26) lander.visible = false;

      // Messages.
      const isSearching = time - searchSince < 5;
      const wanted = place ?? (isSearching ? "search" : null);
      if (wanted) path = wanted;
      messageIn.target = wanted ? 1 : 0;
      relayIn.target = place === "Relay station" ? 1 : place ? 0.35 : 0;
      for (const one of [messageIn, relayIn]) {
        if (isCalm) one.jump(one.target);
        else one.move(passed);
      }
      relay.visible = relayIn.value > 0.02 && !!place;
      relay.rotation.set(0.2, -0.5 + 0.1 * Math.sin(time * 0.3), 0.15);
      let way = 0.9;
      if (path === "Earth") {
        from.copy(antenna);
        to.copy(antenna).addScaledVector(planet, 130);
        side.set(0, 1.2, 0);
        way = 4;
      } else if (path === "Relay station") {
        from.copy(antenna);
        to.copy(relay.position);
        side.set(0.1, 0.35, 0);
        way = 1.3;
      } else {
        from.copy(cabin);
        to.copy(brain);
        side.set(0, 0.32, 0);
      }
      message.update(isCalm ? way * 0.6 : time, pixel, from, to, way, side, messageIn.value);
    },
  };
}
