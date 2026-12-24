// Compares the question in scene 4 with every passage, by meaning.
// Run it again after a change in src/content/documents.ts:
//   cd tools/meaning && npm install && npm run scores
//
// The model is Universal Sentence Encoder: open, small, and running on this computer.
// The website only gets the finished numbers, so visitors never wait for a model.
import { writeFileSync } from "node:fs";
import embeddings from "@energetic-ai/embeddings";
import weights from "@energetic-ai/model-embeddings-en";
import { question } from "../../src/content/documents.ts";
import { cutIntoPassages, passageSizes } from "../../src/search/passages.ts";

const model = await embeddings.initModel(weights.modelSource);
const [questionNumbers] = await model.embed([question]);

const scores = {};
for (const size of passageSizes) {
  const passages = await model.embed(cutIntoPassages(size).map(({ text }) => text));
  scores[size] = passages.map((numbers) => Number(closeness(questionNumbers, numbers).toFixed(4)));
}

const file = new URL("../../src/search/meaning-scores.json", import.meta.url);
writeFileSync(file, JSON.stringify(scores, null, 2) + "\n");

/** Near 1 means almost the same meaning, and near 0 means nothing in common. */
function closeness(a, b) {
  return a.reduce((sum, number, index) => sum + number * b[index], 0);
}
