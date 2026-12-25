/** All colours on the way through a list of colours, so that we don't mix them in every frame. */
export function createTones(colours: string[], count = 200): string[] {
  const stops = colours.map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16)),
  );
  return Array.from({ length: count }, (_, i) => {
    const place = (i / (count - 1)) * (stops.length - 1);
    const first = Math.min(stops.length - 2, Math.floor(place));
    const [from, to] = [stops[first], stops[first + 1]];
    return `rgb(${from.map((part, j) => Math.round(part + (to[j] - part) * (place - first))).join(" ")})`;
  });
}

/** Takes the colour for a number from 0 to 1. */
export const pickTone = (tones: string[], share: number) =>
  tones[Math.round(Math.min(1, Math.max(0, share)) * (tones.length - 1))];
