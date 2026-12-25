import { moonAt, sunlightTime } from "@/space/astronomy";

/** What is true in the sky at this moment. All of it is worked out, and none of it is made up. */
export function describeSky(date: Date): string {
  const seconds = Math.round(sunlightTime(date));
  const { lit, phase, distance } = moonAt(date);
  // The sums are not exact to the kilometre, so we don't pretend that they are.
  const far = (Math.round(distance / 1000) * 1000).toLocaleString("en-GB");
  return `Right now, sunlight needs ${Math.floor(seconds / 60)} min ${seconds % 60} s to reach us. The moon is a ${phase}, ${Math.round(lit * 100)}% lit and about ${far} km away.`;
}
