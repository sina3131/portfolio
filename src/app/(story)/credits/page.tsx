import type { Metadata } from "next";
import { credits } from "@/content/credits";

export const metadata: Metadata = { title: credits.title, description: credits.description };

export default function Credits() {
  return (
    <div className="flex flex-col items-start gap-5">
      <h1 className="title text-4xl xl:text-5xl">{credits.title}</h1>
      <p>{credits.text}</p>
      <ul className="w-full border-t border-line">
        {credits.list.map(({ what, who, licence, href }) => (
          <li key={what} className="border-b border-line py-3">
            <h2 className="font-semibold">{what}</h2>
            <a href={href} className="underline underline-offset-4 outline-offset-2 focus-visible:outline-3">
              {who}
            </a>
            <p className="text-[15px] text-soft">{licence}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
