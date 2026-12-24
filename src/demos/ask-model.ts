import { answers, type Answer } from "@/content/answers";

/** The answer that the model picked, null if it found none, and "asleep" if it did not reply. */
export async function askModel(question: string): Promise<Answer | null | "asleep"> {
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    if (!response.ok) return "asleep";
    const { place }: { place: number | null } = await response.json();
    return place === null ? null : answers[place];
  } catch {
    return "asleep";
  }
}
