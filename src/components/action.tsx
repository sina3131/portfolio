"use client";

import Link from "next/link";

type Look = "strong" | "quiet";

const shape =
  "inline-flex min-h-12 cursor-pointer items-center rounded-full border-[1.5px] border-ink px-5 py-2.5 text-left font-medium underline-offset-4 outline-offset-3 outline-ink hover:underline focus-visible:outline-3";
const looks: Record<Look, string> = {
  strong: "bg-ink text-ground",
  quiet: "",
};

/** Goes to another address, and starts at the top so that nobody on a phone misses the flip. */
export function ActionLink({ look = "quiet", href, children }: { look?: Look; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} onNavigate={() => window.scrollTo(0, 0)} className={`${shape} ${looks[look]}`}>
      {children}
    </Link>
  );
}

/** Saves a file on the visitor's computer. */
export function ActionDownload({ file, children }: { file: string; children: React.ReactNode }) {
  return (
    <a href={file} download className={shape}>
      {children}
    </a>
  );
}

type ButtonProps = {
  look?: Look;
  /** "submit" sends the form that the button stands in. */
  type?: "button" | "submit";
  onClick?: () => void;
  children: React.ReactNode;
};

/** Changes something on this page. */
export function ActionButton({ look = "quiet", type = "button", onClick, children }: ButtonProps) {
  return (
    <button type={type} onClick={onClick} className={`${shape} ${looks[look]}`}>
      {children}
    </button>
  );
}
