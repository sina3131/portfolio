"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cvChoice } from "@/content/cv";
import { ActionButton } from "./action";

/** Asks which CV the visitor wants, and opens it in its own tab. "isAtEdge" is for a button at the right side of a wide screen. */
export function CvChoice({ isAtEdge }: { isAtEdge?: boolean }) {
  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!isOpen) return;
    const leave = (event: Event) => {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      boxRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", leave);
    document.addEventListener("focusin", leave);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
      document.removeEventListener("keydown", escape);
    };
  }, [isOpen]);

  return (
    <div ref={boxRef} className="relative">
      <ActionButton isExpanded={isOpen} controls={id} onClick={() => setIsOpen(!isOpen)}>
        {cvChoice.label}
      </ActionButton>
      <ul
        id={id}
        hidden={!isOpen}
        className={`absolute top-full left-0 z-30 mt-2 w-68 rounded-3xl border border-line bg-ground/95 p-2 backdrop-blur-md ${isAtEdge ? "sm:right-0 sm:left-auto" : ""}`}
      >
        {cvChoice.versions.map(({ name, more, file }) => (
          <li key={file}>
            <a
              href={file}
              target="_blank"
              rel="noopener"
              onClick={() => setIsOpen(false)}
              className="block rounded-2xl px-4 py-2.5 outline-offset-2 outline-ink hover:bg-ink/10 focus-visible:outline-3"
            >
              <span className="font-medium">{name}</span>
              <span className="block text-[15px] text-soft">{more}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
