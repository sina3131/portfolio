"use client";

import { useState } from "react";
import { linkedInAssist } from "@/content/linkedin-assist";
import { findEmptyPhrases } from "@/demos/comment-filter";
import { TextField } from "../text-field";

/** The filter from LinkedIn Assist, running in the browser of the visitor. */
export function CheckComment() {
  const { title, text, post, comment: example, honest } = linkedInAssist.surface.check;
  const [comment, setComment] = useState(example);
  const pieces = findEmptyPhrases(comment);
  const reasons = [...new Set(pieces.flatMap(({ reason }) => reason ?? []))];

  return (
    <section className="flex w-full flex-col gap-4">
      <h2 className="text-xl font-medium">{title}</h2>
      <p>{text}</p>
      <p>The post: “{post}”</p>
      <TextField label="The comment" value={comment} onChange={setComment} rows={5} />
      {comment.trim() && (
        <div aria-live="polite" className="flex flex-col gap-3">
          <p className="border-l border-gold/70 pl-3">
            {pieces.map(({ text, reason }, index) =>
              reason ? (
                <s key={index} className="bg-ink px-1 text-ground">
                  {text}
                </s>
              ) : (
                <span key={index}>{text}</span>
              ),
            )}
          </p>
          <p className="font-semibold">
            {reasons.length ? `Found: ${reasons.join(". ")}.` : "Nothing found. It may well be a person."}
          </p>
        </div>
      )}
      <p>{honest}</p>
    </section>
  );
}
