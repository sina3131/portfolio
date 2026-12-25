import type { DescentNews } from "@/playground/descent";
import type { PictureName } from "@/playground/goals";
import type { TrainingSettings } from "@/playground/network";

export const door = {
  opening: "Every good answer starts out wrong.",
  who: "I’m Alisina, a forward deployed engineer. I find out what the problem really is, then build what solves it.",
  toShortVersion: "Show me the surface",
  toStory: "Take me underneath",
  views: { landscape: "Gradient descent", network: "Neural network" },
  viewsLabel: "What to play with",
  startOver: "Start over",
  pause: "Pause",
  play: "Play",
};

export const landscape = {
  text: "Every dot looks for the lowest valley, but it only feels the slope under its feet. AI learns the same way. Drag to turn the map, click to drop a dot.",
  step: "Step size",
  momentum: "Momentum",
  hills: "Hills",
  news({ found, stuck, lost, total }: DescentNews) {
    const score = `${found} of ${total} found the lowest valley.`;
    if (lost > total / 4) return `${score} The steps are too big, so they jump off the map.`;
    if (stuck > found && stuck > total / 4) {
      return `${score} The others are stuck in a smaller one. Try more momentum.`;
    }
    if (found > total * 0.7) return `${score} Good settings.`;
    return score;
  },
};

export const network = {
  title: "A neural network that learns",
  text: "It starts out knowing nothing, and learns to draw the goal by being wrong thousands of times. Every square shows what one neuron sees.",
  neurons: "Neurons per layer",
  step: "Step size",
  picture: "What should it learn?",
  pictures: [
    { value: "heart", label: "Heart" },
    { value: "ring", label: "Ring" },
    { value: "waves", label: "Waves" },
  ] satisfies { value: PictureName; label: string }[],
  news(rounds: number, right: number, { neurons, step }: TrainingSettings) {
    const score = `Round ${rounds}: ${Math.round(right * 100)}% right.`;
    if (step > 0.12 && rounds > 200) return `${score} With steps this big it forgets what it learned.`;
    if (right > 0.95) return `${score} It has got it.`;
    if (neurons < 4 && rounds > 800) return `${score} It needs more neurons for this one.`;
    if (step < 0.002 && rounds > 200) return `${score} The steps are tiny, so this takes a while.`;
    return score;
  },
};
