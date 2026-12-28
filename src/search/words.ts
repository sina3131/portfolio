/** The places in the list that have a score, best first. */
export function rank(scores: number[]): number[] {
  return scores
    .map((score, id) => ({ score, id }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
}

const commonWords = new Set(
  "a about am an and are as at be before by can did do does for from how i if in is it its me of on or our tell that the their them there they this to we what when where who with you your these have need needs vad var vi du kan man på till med ditt".split(" "),
);

/** The words of a text in small letters, without the ones that every text has. */
export function toWords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-zåäö0-9]+(?:-[a-z0-9]+)*/g) ?? [];
  return words.filter((word) => !commonWords.has(word));
}

/**
 * BM25, the classic formula for word search. A passage scores high when it has the
 * words of the question, above all the rare ones. Long passages get a small penalty.
 */
export function scoreByWords(question: string, passages: string[]): number[] {
  const texts = passages.map(toWords);
  const averageLength = texts.reduce((sum, words) => sum + words.length, 0) / texts.length;

  return texts.map((words) => {
    let score = 0;
    for (const wanted of new Set(toWords(question))) {
      const times = words.filter((word) => word === wanted).length;
      if (!times) continue;
      const passagesWithWord = texts.filter((other) => other.includes(wanted)).length;
      const rarity = Math.log(1 + (texts.length - passagesWithWord + 0.5) / (passagesWithWord + 0.5));
      const length = 0.25 + 0.75 * (words.length / averageLength);
      score += (rarity * times * 2.2) / (times + 1.2 * length);
    }
    return score;
  });
}
