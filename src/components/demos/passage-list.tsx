import type { Passage } from "@/search/passages";

export function PassageList({ passages }: { passages: Passage[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {passages.map(({ id, title, year, text }) => (
        <li key={id} className="border-l border-gold/70 pl-3">
          <span className="font-semibold">
            {title}, {year}
          </span>
          <br />
          {text}
        </li>
      ))}
    </ol>
  );
}
