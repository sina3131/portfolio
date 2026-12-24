import "server-only";

/** Where the answer service is, or null if this copy of the site has none. */
export function getAnswerService(): { url: string; key: string } | null {
  const { ANSWER_SERVICE_URL: url, ANSWER_SERVICE_KEY: key } = process.env;
  return url && key ? { url, key } : null;
}
