import type { Step } from "@/content/scene";

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex list-decimal flex-col gap-2 pl-6">
      {steps.map(({ text, important }) => (
        <li key={text} className={important ? "text-2xl font-semibold text-white" : undefined}>
          {text}
        </li>
      ))}
    </ol>
  );
}
