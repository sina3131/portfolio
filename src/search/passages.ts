import { documents } from "../content/documents.ts";

export const passageSizes = ["sentence", "paragraph", "document"] as const;
export type PassageSize = (typeof passageSizes)[number];

export type Passage = { id: number; title: string; year: number; text: string };

/** Cuts every document into passages. The search finds passages, not whole documents. */
export function cutIntoPassages(size: PassageSize): Passage[] {
  return documents
    .flatMap(({ title, year, paragraphs }) => {
      const texts = {
        sentence: paragraphs.flat(),
        paragraph: paragraphs.map((sentences) => sentences.join(" ")),
        document: [paragraphs.flat().join(" ")],
      }[size];
      return texts.map((text) => ({ title, year, text }));
    })
    .map((passage, id) => ({ id, ...passage }));
}
