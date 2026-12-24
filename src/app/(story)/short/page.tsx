import type { Metadata } from "next";
import { ActionLink } from "@/components/action";

export const metadata: Metadata = {
  title: "The short version",
  description:
    "Alisina Faramarzi, forward deployed engineer: what I do, three things to know and where I have worked.",
};

const line = [
  { when: "2026 to now", where: "Eggsplain", what: "Forward Deployed Engineer" },
  { when: "2024 to 2026", where: "Substorm", what: "AI Engineer and Backend Engineer" },
  { when: "2023 to 2024", where: "Substorm", what: "AI projects" },
  { when: "2022 to 2024", where: "Nackademin", what: "Machine learning and Python" },
  { when: "2021 to 2023", where: "Södertörn University", what: "Bachelor’s degree in economics" },
  { when: "2019 to 2021", where: "Face2face Design & Communication", what: "Sales Team Leader" },
];

export default function ShortVersion() {
  return (
    <div className="flex flex-col items-start gap-5 lg:py-10">
      <h1 className="text-2xl leading-tight font-medium tracking-tight text-balance xl:text-3xl">
        I’m Alisina. I work as a forward deployed engineer: I sit with the people who have the
        problem, then build the thing that solves it.
      </h1>
      <h2 className="mt-2 font-semibold">Three things to know</h2>
      <ol className="flex list-decimal flex-col gap-3 pl-5">
        <li>
          <strong>I build it.</strong> Backend systems, AI services and web apps, from first sketch
          to running in the client’s environment.
        </li>
        <li>
          <strong>I can sit in the meeting.</strong> I closed more than 1,000 sales and led a team
          before I wrote software for a living.
        </li>
        <li>
          <strong>I finish things on my own.</strong> I designed and built LinkedIn Assist alone: a
          browser extension, a web app and the services behind them.
        </li>
      </ol>
      <h2 className="mt-2 font-semibold">The line so far</h2>
      <ul className="flex flex-col gap-3">
        {line.map(({ when, where, what }) => (
          <li key={when} className="grid grid-cols-[7.5rem_1fr] gap-x-3">
            <span>{when}</span>
            <span>
              <strong>{where}</strong>
              <br />
              {what}
            </span>
          </li>
        ))}
      </ul>
      <p>Swedish and Persian are native, English is fluent.</p>
      <ActionLink href="/scene/1" look="strong">
        Now take me underneath
      </ActionLink>
    </div>
  );
}
