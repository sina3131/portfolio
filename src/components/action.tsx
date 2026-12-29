"use client";

import Link from "next/link";

type Look = "strong" | "quiet";

const shape =
  "inline-flex min-h-12 cursor-pointer items-center rounded-full border px-5 py-2.5 text-left font-medium outline-offset-3 outline-ink transition-colors focus-visible:outline-3";
const looks: Record<Look, string> = {
  strong: "border-transparent bg-ink text-ground hover:bg-white",
  quiet: "border-line bg-ground/40 backdrop-blur-md hover:border-ink/60 hover:bg-ink/10",
};

/** Goes to another address, and starts at the top so that nobody on a phone misses the flip. */
export function ActionLink({ look = "quiet", href, children }: { look?: Look; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} onNavigate={() => window.scrollTo(0, 0)} className={`${shape} ${looks[look]}`}>
      {children}
    </Link>
  );
}

type ButtonProps = {
  look?: Look;
  /** "submit" sends the form that the button stands in. */
  type?: "button" | "submit";
  onClick?: () => void;
  /** For a button that shows and hides something: is it open, and the id of what it opens. */
  isExpanded?: boolean;
  controls?: string;
  children: React.ReactNode;
};

/** Changes something on this page. */
export function ActionButton({ look = "quiet", type = "button", onClick, isExpanded, controls, children }: ButtonProps) {
  return (
    <button type={type} onClick={onClick} aria-expanded={isExpanded} aria-controls={controls} className={`${shape} ${looks[look]}`}>
      {children}
    </button>
  );
}
