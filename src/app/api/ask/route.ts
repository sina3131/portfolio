import { answers } from "@/content/answers";
import { getAnswerService } from "@/server/answer-service";

const longestWait = 8_000;

/**
 * Passes a question to the model on Alisina's Mac, and keeps the key away from the browser.
 * Any problem gives the same reply, 503, and then the browser uses its own word search.
 */
export async function POST(request: Request) {
  const service = getAnswerService();
  const question = await readQuestion(request);
  if (!question) return new Response(null, { status: 400 });
  if (!service) return new Response(null, { status: 503 });

  try {
    const response = await fetch(new URL("/pick", service.url), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${service.key}` },
      body: JSON.stringify({
        question,
        answers: answers.map(({ question, answer }) => ({ question, answer })),
      }),
      signal: AbortSignal.timeout(longestWait),
      cache: "no-store",
    });
    if (!response.ok) return new Response(null, { status: 503 });

    const { place }: { place: unknown } = await response.json();
    if (place !== null && !answers[Number(place)]) return new Response(null, { status: 503 });
    return Response.json({ place });
  } catch {
    return new Response(null, { status: 503 });
  }
}

async function readQuestion(request: Request): Promise<string | null> {
  try {
    const { question } = await request.json();
    const isFine = typeof question === "string" && question.trim() && question.length <= 200;
    return isFine ? question.trim() : null;
  } catch {
    return null;
  }
}
