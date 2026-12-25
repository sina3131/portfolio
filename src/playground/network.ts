import type { PictureName } from "./goals";
import { goals } from "./goals";

/** The settings that a visitor can change on the network. */
export type TrainingSettings = {
  /** How much the network changes after each round. */
  step: number;
  /** How many neurons stand in each of the two middle layers. */
  neurons: number;
  picture: PictureName;
};

/** One layer: every neuron has a weight for each input, and one extra number, the bias. */
type Layer = {
  inputs: number;
  outputs: number;
  weights: Float64Array;
  slopes: Float64Array;
  /** Adam remembers the average slope and its size, to find a good step for each weight. */
  average: Float64Array;
  size: Float64Array;
  values: Float64Array;
  blame: Float64Array;
};

export type Network = { layers: Layer[]; rounds: number };

const pointsInRound = 48;

function createLayer(inputs: number, outputs: number, random: () => number): Layer {
  const count = (inputs + 1) * outputs;
  const spread = Math.sqrt(3 / inputs);
  return {
    inputs,
    outputs,
    weights: Float64Array.from({ length: count }, () => (random() * 2 - 1) * spread),
    slopes: new Float64Array(count),
    average: new Float64Array(count),
    size: new Float64Array(count),
    values: new Float64Array(outputs),
    blame: new Float64Array(outputs),
  };
}

/** Two numbers go in, the place in the picture. One comes out: -1 is empty and 1 is filled. */
export function createNetwork(neurons: number, random: () => number = Math.random): Network {
  return {
    layers: [
      createLayer(2, neurons, random),
      createLayer(neurons, neurons, random),
      createLayer(neurons, 1, random),
    ],
    rounds: 0,
  };
}

/** Sends one place through the network. Each layer keeps its values, so we can look at them. */
export function run({ layers }: Network, x: number, y: number): number {
  let input: ArrayLike<number> = [x * 2, y * 2];
  for (const { inputs, outputs, weights, values } of layers) {
    for (let neuron = 0; neuron < outputs; neuron++) {
      const start = neuron * (inputs + 1);
      let sum = weights[start + inputs];
      for (let i = 0; i < inputs; i++) sum += weights[start + i] * input[i];
      values[neuron] = Math.tanh(sum);
    }
    input = values;
  }
  return input[0];
}

/**
 * One round of learning: guess for some random places, find out how each weight added to the
 * mistakes, and change every weight a little.
 */
export function train(network: Network, settings: TrainingSettings, random = Math.random) {
  const { layers } = network;
  const isFilled = goals[settings.picture];
  for (const { slopes } of layers) slopes.fill(0);

  for (let point = 0; point < pointsInRound; point++) {
    const x = random() * 2 - 1;
    const y = random() * 2 - 1;
    const guess = run(network, x, y);
    layers[2].blame[0] = guess - (isFilled(x, y) ? 1 : -1);

    // The blame goes backwards through the network. This is called backpropagation.
    for (let number = 2; number >= 0; number--) {
      const { inputs, outputs, weights, slopes, values, blame } = layers[number];
      const before = number ? layers[number - 1] : null;
      const input = before ? before.values : [x * 2, y * 2];
      before?.blame.fill(0);
      for (let neuron = 0; neuron < outputs; neuron++) {
        const start = neuron * (inputs + 1);
        // The last layer uses a rule that keeps learning even when the guess is very wrong.
        const share = number === 2 ? blame[neuron] : blame[neuron] * (1 - values[neuron] ** 2);
        for (let i = 0; i < inputs; i++) {
          slopes[start + i] += share * input[i];
          if (before) before.blame[i] += share * weights[start + i];
        }
        slopes[start + inputs] += share;
      }
    }
  }

  network.rounds++;
  const warmAverage = 1 - 0.9 ** network.rounds;
  const warmSize = 1 - 0.999 ** network.rounds;
  for (const { weights, slopes, average, size } of layers) {
    for (let i = 0; i < weights.length; i++) {
      const slope = slopes[i] / pointsInRound;
      average[i] = 0.9 * average[i] + 0.1 * slope;
      size[i] = 0.999 * size[i] + 0.001 * slope * slope;
      const change = average[i] / warmAverage / (Math.sqrt(size[i] / warmSize) + 1e-8);
      weights[i] -= settings.step * change;
    }
  }
}

/** The share of the picture that the network gets right, from 0 to 1. */
export function shareRight(network: Network, picture: PictureName): number {
  const side = 30;
  let right = 0;
  for (let row = 0; row < side; row++) {
    for (let column = 0; column < side; column++) {
      const x = ((column + 0.5) / side) * 2 - 1;
      const y = ((row + 0.5) / side) * 2 - 1;
      if (run(network, x, y) > 0 === goals[picture](x, y)) right++;
    }
  }
  return right / side ** 2;
}
