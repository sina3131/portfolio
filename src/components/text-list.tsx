/** A heading with a list of short sentences under it. */
export function TextList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-medium">{title}</h2>
      <ul className="flex list-disc flex-col gap-2 pl-6">
        {items.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </section>
  );
}
