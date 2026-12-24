"use client";

import { useState } from "react";
import { linkedInAssist } from "@/content/linkedin-assist";
import { learn, newProfile, type Outcome } from "@/demos/writing-profile";
import { ActionButton } from "../action";
import { TextField } from "../text-field";

/** The learning rule from LinkedIn Assist, for two of its numbers. */
export function TeachProfile() {
  const { title, text, comment: example } = linkedInAssist.underneath.learn;
  const [comment, setComment] = useState(example);
  const [profile, setProfile] = useState(newProfile);
  const teach = (outcome: Outcome) => setProfile(learn(profile, comment, outcome));

  return (
    <section className="flex w-full flex-col gap-4">
      <h2 className="text-xl font-medium">{title}</h2>
      <p>{text}</p>
      <TextField label="Your comment" value={comment} onChange={setComment} rows={3} />
      <div className="flex flex-wrap gap-2">
        <ActionButton onClick={() => teach("published")}>Publish as it was</ActionButton>
        <ActionButton onClick={() => teach("edited")}>Publish after an edit</ActionButton>
        {profile !== newProfile && (
          <ActionButton onClick={() => setProfile(newProfile)}>Forget everything</ActionButton>
        )}
      </div>
      <dl aria-live="polite" className="flex flex-col gap-3">
        <Bar
          label="Words in a sentence"
          value={profile.wordsPerSentence.toFixed(1)}
          share={profile.wordsPerSentence / 30}
        />
        <Bar
          label="Sentences that are questions"
          value={`${Math.round(profile.questionShare * 100)}%`}
          share={profile.questionShare}
        />
      </dl>
    </section>
  );
}

function Bar({ label, value, share }: { label: string; value: string; share: number }) {
  return (
    <div>
      <div className="flex justify-between gap-3">
        <dt>{label}</dt>
        <dd className="font-semibold tabular-nums">{value}</dd>
      </div>
      <div aria-hidden className="mt-1 h-2 rounded-full border border-ink">
        <div
          className="h-full rounded-full bg-ink motion-safe:transition-[width] motion-safe:duration-500"
          style={{ width: `${Math.min(1, share) * 100}%` }}
        />
      </div>
    </div>
  );
}
