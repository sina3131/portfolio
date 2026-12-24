/** The word lists come from LinkedIn Assist. */
const lists = [
  {
    reason: "An opening that fits every post",
    pattern:
      /^\s*(great post|thanks for sharing|interesting|love this|(this is )?so true|amazing|awesome|well said|couldn['’]t agree more|spot on|100%|this resonates)\b!?/gi,
  },
  {
    reason: "Praise without content",
    pattern:
      /\b(truly inspiring|incredibly insightful|absolutely brilliant|such an important|couldn['’]t have said it better|really resonates)\b/gi,
  },
  {
    reason: "Office language",
    pattern:
      /\b(leverage|synergy|synergies|circle back|deep dive|game[- ]changer|moving the needle|at the end of the day|it goes without saying|in today['’]s fast[- ]paced|thought leadership|best[- ]in[- ]class|robust|holistic|paradigm shift)\b/gi,
  },
];

export type Piece = { text: string; reason: string | null };

/** Cuts the comment into pieces, and gives a reason for each piece the filter reacts to. */
export function findEmptyPhrases(comment: string): Piece[] {
  const found = lists
    .flatMap(({ reason, pattern }) =>
      [...comment.matchAll(pattern)].map((match) => ({ start: match.index, text: match[0], reason })),
    )
    .sort((a, b) => a.start - b.start);

  const pieces: Piece[] = [];
  let position = 0;
  for (const { start, text, reason } of found) {
    if (start < position) continue;
    pieces.push({ text: comment.slice(position, start), reason: null }, { text, reason });
    position = start + text.length;
  }
  pieces.push({ text: comment.slice(position), reason: null });
  return pieces.filter(({ text }) => text);
}
