import { BufferAttribute, BufferGeometry, Group, Line, LineBasicMaterial, Vector3 } from "three";
import { createFollower, nearestTurn } from "@/space/motion";
import { type Astronaut, createAstronaut, createTablet, mixPoses, type Person, pointing, type Pose, resting, thumbUp, waving, working } from "./astronaut";
import type { Paints } from "./paint";
import type { Specks } from "./effects";
import type { CrewName, Doing, Place, View } from "./views";

const PEOPLE: Record<CrewName, Person> = {
  mira: { name: "Mira", suit: "#d2571a", stripes: "#e9efec" },
  vega: { name: "Vega", suit: "#e9efec", stripes: "#2b4a7d" },
  leila: { name: "Leila", suit: "#e9efec", stripes: "#2f6fc4" },
  alisina: { name: "Alisina", suit: "#e9efec", stripes: "#1d2b2a" },
};
/** An astronaut is almost 2 long. Next to the ship, that would be a giant. */
const SIZE = 0.29;
const poses: Record<Doing, Pose> = { waves: resting, works: working, points: pointing, rests: resting };
/** How long somebody waves, shows a thumb or shakes their head. */
const REACTION = 3;
/** Somebody who waves does it again after this many seconds. */
const WAVE_AGAIN = 13;
const LINE_POINTS = 40;

type Member = {
  who: CrewName;
  body: Astronaut;
  holder: Group;
  x: ReturnType<typeof createFollower>;
  y: ReturnType<typeof createFollower>;
  z: ReturnType<typeof createFollower>;
  turn: ReturnType<typeof createFollower>;
  size: ReturnType<typeof createFollower>;
  doing: Doing;
  pose: Pose;
  reaction: { kind: "wave" | "yes" | "no"; since: number } | null;
  isHere: boolean;
  /** The line that keeps them from drifting away. */
  line: Line<BufferGeometry, LineBasicMaterial>;
};

export function createCrew(paints: Paints, specks: Specks) {
  const root = new Group();
  const members = new Map<CrewName, Member>();
  let place: Place = "yard";
  let time = 0;

  function find(who: CrewName) {
    const known = members.get(who);
    if (known) return known;
    const body = createAstronaut(paints, PEOPLE[who]);
    if (who === "leila") body.hold(createTablet(paints), "left", [-0.06, -0.36, 0.09]);
    const holder = new Group();
    holder.add(body.root);
    // They turn around their middle, not around their feet.
    body.root.position.y = -1;
    const geometry = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(LINE_POINTS * 3), 3));
    const line = new Line(geometry, new LineBasicMaterial({ color: "#f1c56a" }));
    line.frustumCulled = false;
    root.add(holder, line);
    const [x, y, z] = [0, 0, 0].map(() => createFollower(0, 2.2));
    const member: Member = { who, body, holder, line, x, y, z, turn: createFollower(0, 1.6), size: createFollower(SIZE, 1.6), doing: "rests", pose: resting, reaction: null, isHere: false };
    members.set(who, member);
    return member;
  }

  function react(member: Member, kind: "wave" | "yes" | "no") {
    member.reaction = { kind, since: time };
  }

  function drawLine({ line, holder }: Member) {
    const [from, to] = [new Vector3(-0.19, 0.02, -0.1).applyMatrix4(holder.matrixWorld), holder.position.clone()];
    to.set(Math.min(4.6, Math.max(-4, to.x - 0.9)), 0.34 * Math.sign(to.y || 1), 0.34);
    const places = line.geometry.getAttribute("position");
    const long = from.distanceTo(to);
    for (let i = 0; i < LINE_POINTS; i++) {
      const share = i / (LINE_POINTS - 1);
      const loose = Math.sin(share * Math.PI) * long * 0.13;
      // Nothing pulls a loose line down here, so it lies in waves.
      places.setXYZ(
        i,
        from.x + (to.x - from.x) * share + loose * Math.sin(share * 9 + time * 0.3),
        from.y + (to.y - from.y) * share + loose * Math.cos(share * 7 + time * 0.24),
        from.z + (to.z - from.z) * share + loose * 0.7 * Math.sin(share * 6 + 1),
      );
    }
    places.needsUpdate = true;
  }

  return {
    root,
    show(view: View, isQuick: boolean) {
      const isNewPlace = view.place !== place;
      place = view.place;
      for (const [who, member] of members) {
        if (view.crew.some((one) => one.who === who)) continue;
        member.isHere = false;
        member.y.target += 5;
        member.z.target -= 5;
        if (isQuick || isNewPlace) member.holder.visible = false;
      }
      for (const { who, at, turn, size, doing } of view.crew) {
        const member = find(who);
        const isNew = !member.isHere;
        const scale = size === 1 ? 1 : SIZE * (size ?? 0.5) * 2;
        const goal = [at[0], at[1] + scale, at[2]];
        [member.x, member.y, member.z].forEach((one, i) => {
          one.target = goal[i];
          if (isQuick) one.jump(goal[i]);
          else if (isNew) {
            one.jump(goal[i] + [0.6, 2.4, -1.4][i]);
            one.target = goal[i];
          }
        });
        member.turn.target = nearestTurn(turn, member.turn.value);
        member.size.target = scale;
        if (isQuick || isNew) {
          member.turn.jump(turn);
          member.size.jump(scale);
        }
        member.doing = doing;
        member.isHere = member.holder.visible = true;
        member.reaction = doing === "waves" ? { kind: "wave", since: time + (isQuick ? -1 : 1.4) } : null;
      }
    },
    /** Nobody stays outside when the engines start. */
    goInside() {
      for (const member of members.values()) {
        if (!member.isHere) continue;
        member.isHere = false;
        [member.x.target, member.y.target, member.z.target, member.size.target] = [4.4, 0, 0.3, 0.04];
      }
    },
    /** Everybody here answers to what the visitor did. */
    react(kind: "wave" | "yes" | "no") {
      for (const member of members.values()) if (member.isHere) react(member, kind);
    },
    isOutside: () => [...members.values()].some(({ holder }) => holder.visible),
    /** What the visitor can click on. */
    getPlaces: () => [...members.values()].filter(({ isHere }) => isHere).map((member) => ({ at: member.holder.position, radius: member.size.value * 1.05, wave: () => react(member, "wave") })),
    /** "look" is where the pointer is on the screen, from -1 to 1. "facing" is the direction of the camera. */
    update(now: number, passed: number, look: { x: number; y: number }, facing: number, isCalm: boolean) {
      time = now;
      let i = 0;
      for (const member of members.values()) {
        i++;
        const { holder, body, x, y, z, turn, size, line } = member;
        line.visible = holder.visible && (place === "yard" || place === "mars") && size.value < 0.9;
        if (!holder.visible) continue;
        for (const one of [x, y, z, turn, size]) {
          if (isCalm) one.jump(one.target);
          else one.move(passed);
        }
        if (!member.isHere && Math.abs(y.target - y.value) + Math.abs(x.target - x.value) < 0.4) {
          holder.visible = line.visible = false;
          continue;
        }
        const slow = now * 0.5 + i * 2.1;
        const wide = size.value;
        const was = holder.position.clone();
        holder.position.set(x.value + 0.05 * wide * Math.sin(slow * 0.7), y.value + 0.09 * wide * Math.sin(slow), z.value);
        holder.scale.setScalar(wide);
        holder.rotation.set(0.07 * Math.sin(slow * 0.8), turn.value + 0.08 * Math.sin(slow * 0.6), 0.06 * Math.sin(slow * 0.9 + 1));
        if (place === "lost") holder.rotation.set(now * 0.13 + 0.4, now * 0.17 - 0.3, now * 0.09 + 0.5);
        // The small jets of the backpack, when somebody is on their way.
        const speed = passed ? was.distanceTo(holder.position) / passed : 0;
        if (!isCalm && speed > 0.35 && Math.random() < 0.4) {
          const push = was.sub(holder.position).normalize().multiplyScalar(0.8);
          specks.add(holder.position.clone().add(new Vector3(0, 0.25 * wide, -0.4 * wide)), push, { life: 0.7, size: 0.05 + 0.1 * wide, tint: "#6f8f9c" });
        }

        const { reaction, doing } = member;
        const age = reaction ? now - reaction.since : 99;
        const isReacting = age >= 0 && age < REACTION;
        if (doing === "waves" && age > WAVE_AGAIN) react(member, "wave");
        const goal = isReacting && reaction!.kind !== "no" ? (reaction!.kind === "wave" ? waving : thumbUp) : poses[doing];
        member.pose = mixPoses(member.pose, goal, isCalm ? 1 : 1 - Math.exp(-passed * 4.5));
        const { pose } = member;
        const live: Pose = { ...pose, head: [...pose.head], elbows: [...pose.elbows], shoulders: [[...pose.shoulders[0]], [...pose.shoulders[1]]], hips: [[...pose.hips[0]], [...pose.hips[1]]] };
        if (isReacting && reaction!.kind === "wave") live.shoulders[1][1] += 0.26 * Math.sin(age * 7.5);
        else if (doing === "works") {
          live.elbows[0] += 0.1 * Math.sin(now * 3.1 + i);
          live.elbows[1] += 0.16 * Math.sin(now * 2.3 + i);
        }
        live.hips[0][0] += 0.08 * Math.sin(slow * 1.1);
        live.hips[1][0] += 0.08 * Math.sin(slow * 1.1 + 2);
        // The head follows the pointer, but no neck turns more than this.
        const away = nearestTurn(facing - holder.rotation.y, 0);
        const limit = (value: number, most: number) => Math.min(most, Math.max(-most, value));
        const follows = doing === "works" && !isReacting ? 0.25 : 1;
        live.head[1] += limit(away * 0.7 + look.x * 0.5, 0.75) * follows;
        live.head[0] += limit(-look.y * 0.3, 0.3) * follows;
        if (isReacting && reaction!.kind === "no") live.head[1] += 0.45 * Math.sin(age * 8) * Math.max(0, 1 - age / 1.8);
        body.setPose(live);
        holder.updateMatrixWorld();
        if (line.visible) drawLine(member);
      }
    },
    dispose() {
      for (const { line } of members.values()) line.material.dispose();
    },
  };
}
