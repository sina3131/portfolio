export function ToolList({ tools }: { tools: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tools.map((tool) => (
        <li key={tool} className="rounded-full border border-ink/50 px-3 py-1 font-mono text-[14px]">
          {tool}
        </li>
      ))}
    </ul>
  );
}
