import type { Metadata } from "next";
import { ActionLink } from "@/components/action";
import { TestSearch } from "@/components/demos/test-search";
import { TextList } from "@/components/text-list";
import { testing } from "@/content/testing";
import { testSearch } from "@/evaluation/test-search";

export const metadata: Metadata = { title: testing.title, description: testing.description };

export default function Testing() {
  return (
    <div className="flex flex-col items-start gap-6">
      <h1 className="title text-4xl xl:text-5xl">{testing.opening}</h1>
      {testing.text.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <TestSearch />

      <section className="flex w-full flex-col gap-3">
        <h2 className="text-xl font-medium">{testing.changeTitle}</h2>
        <p>{testing.changeText}</p>
        <table className="w-full text-left tabular-nums">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2 pr-3 font-semibold">{testing.columns.set}</th>
              <th className="py-2 pr-3 font-semibold">{testing.columns.before}</th>
              <th className="py-2 font-semibold">{testing.columns.after}</th>
            </tr>
          </thead>
          <tbody>
            {testing.sets.map(({ value, label }) => (
              <tr key={value} className="border-b border-line align-top">
                <th className="py-2 pr-3 font-medium">{label}</th>
                <td className="py-2 pr-3">
                  <Result {...testing.before[value]} />
                </td>
                <td className="py-2">
                  <Result {...testSearch(value)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <TextList title={testing.lessonsTitle} items={testing.lessons} />
      <TextList title={testing.openTitle} items={testing.open} />
      <div className="flex flex-wrap gap-3">
        <ActionLink href="/ask" look="strong">
          {testing.toAsk}
        </ActionLink>
        <ActionLink href={testing.codeHref}>{testing.toCode}</ActionLink>
      </div>
    </div>
  );
}

function Result({ right, wrong, total }: { right: number; wrong: number; total: number }) {
  return (
    <>
      <strong>
        {right} of {total} {testing.right}
      </strong>
      <br />
      {wrong} {testing.wrong}
    </>
  );
}
