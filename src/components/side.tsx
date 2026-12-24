export type SideName = "surface" | "underneath";

/** Everything inside gets the colours of this side. */
export function Side({ name, children }: { name: SideName; children: React.ReactNode }) {
  return (
    <div data-side={name} className="bg-ground text-ink">
      {children}
    </div>
  );
}
