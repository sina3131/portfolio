import type { DoorName } from "@/cosmos/show-cosmos";
import type { DescentNews } from "@/playground/descent";
import type { PictureName } from "@/playground/goals";
import type { TrainingSettings } from "@/playground/network";

export const door = {
  /** The full stop is not here, because the page paints it red. */
  opening: "Small steps, in the right direction",
  who: "I’m Alisina, a forward deployed engineer. I find out what the problem really is, then build what solves it.",
  /** The three doors, from the most important one to the least. */
  doors: [
    { name: "star", href: "/short", label: "My experience", more: "Companies, projects and my CV" },
    { name: "ship", href: "/mission/1", label: "Build a starship with me", more: "" },
    { name: "earth", href: "/about", label: "About Alisina", more: "" },
  ] satisfies { name: DoorName; href: string; label: string; more: string }[],
  tryIt: "Try the settings",
  hideIt: "Hide the settings",
  views: { landscape: "Gradient descent", network: "Neural network" },
  viewsLabel: "What to play with",
  startOver: "Start over",
  pause: "Pause",
  play: "Play",
};

export const landscape = {
  text: "The dots are looking for the lowest valley, right below the star. They can’t see it. They only feel the slope under their feet, and AI learns the same way.",
  step: "Step size",
  momentum: "Momentum",
  hills: "Hills",
  news({ found, stuck, lost, total }: DescentNews) {
    if (total < 10) return "They have just started.";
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
  text: "It starts out knowing nothing, and learns to draw the red goal by being wrong thousands of times. Every square shows what one neuron sees.",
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
